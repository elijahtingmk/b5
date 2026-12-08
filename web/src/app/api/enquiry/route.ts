import { z } from 'zod';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { getDb } from '@/db';
import { notifyOwner, sendEnquiryEmail } from '@/lib/notify';
import { isJsonContentType, readLimitedBody } from '@/lib/type-result';
import {
  enquiryReturnLocation,
  sharedTypeFromForm,
  sourcePageFor,
  typeAlertLines
} from '@/lib/type-share';
import {
  ECS_NOTICE_VERSION,
  ENQUIRY_JSON_MAX,
  MAIN_SITE_NOTICE_VERSION,
  TYPES_SITE_HOST,
  TYPES_SITE_ORIGIN,
  allowedOrigins,
  ecsAlertLines,
  ecsJsonStrings,
  ecsSourcePage,
  ecsTurnstileHostOk,
  enquiryCors,
  hrdCorp,
  isEcsOrigin,
  needs,
  parseEcsFields,
  sizes
} from '@/config/enquiry';

export const dynamic = 'force-dynamic';

const keys = <T extends object>(o: T) =>
  Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined)
    .optional();

const enquirySchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  organisation: optional(150),
  need: z.enum(keys(needs)),
  size: z.enum(keys(sizes)).optional(),
  hrd: z.enum(keys(hrdCorp)).optional(),
  phone: optional(40),
  message: optional(2000),
  from: optional(200)
});

// Submissions faster than this after the page loaded are treated as bots.
const MIN_FILL_MS = 3000;

function back(origin: string, query: string) {
  const headers = new Headers({
    Location: enquiryReturnLocation(origin, query, TYPES_SITE_ORIGIN),
    'Cache-Control': 'no-store'
  });
  const cors = enquiryCors(origin);
  if (cors) {
    for (const [name, value] of Object.entries(cors)) headers.set(name, value);
  }
  return new Response(null, { status: 303, headers });
}

function ecsResponse(origin: string, status: number, error?: string) {
  return Response.json(error ? { ok: false, error } : { ok: true }, {
    status,
    headers: enquiryCors(origin) ?? { 'Cache-Control': 'no-store' }
  });
}

async function turnstileResult(
  secret: string,
  token: string,
  ip: string | null
): Promise<{ success: boolean; hostname?: string }> {
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const res = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    { method: 'POST', body }
  );
  const data = (await res.json()) as { success?: boolean; hostname?: string };
  return {
    success: data.success === true,
    hostname: typeof data.hostname === 'string' ? data.hostname : undefined
  };
}

export async function OPTIONS(request: Request) {
  const headers = enquiryCors(request.headers.get('Origin'));
  if (!headers) {
    return new Response(null, {
      status: 403,
      headers: { 'Cache-Control': 'no-store' }
    });
  }
  return new Response(null, { status: 204, headers });
}

// The drelijah.org contact form is a plain HTML form that posts here; we
// answer with a redirect back to the contact page, so it works without
// cross-origin JavaScript. ecstraining.com.my posts JSON and gets JSON back.
export async function POST(request: Request) {
  const origin = request.headers.get('Origin') ?? '';
  if (!allowedOrigins.includes(origin)) {
    return new Response('Forbidden', { status: 403 });
  }
  if (isEcsOrigin(origin)) return postEcsEnquiry(request, origin);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return back(origin, 'error=invalid');
  }
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value : undefined;
  };

  // Bot traps: a hidden field people never fill, and a minimum fill time.
  const started = Number(field('started'));
  if (field('website') || (started && Date.now() - started < MIN_FILL_MS)) {
    return back(origin, 'sent=1');
  }

  // site "ecs" is accepted only from the ECS origins, handled above.
  if ((field('site') ?? '').trim() === 'ecs') {
    return back(origin, 'error=invalid');
  }

  const { env } = await getCloudflareContext({ async: true });
  const secret = (env as { TURNSTILE_SECRET?: string }).TURNSTILE_SECRET;
  if (secret) {
    const token = field('cf-turnstile-response') ?? '';
    const ip = request.headers.get('CF-Connecting-IP');
    const checked = await turnstileResult(secret, token, ip).catch(() => ({
      success: false,
      hostname: undefined
    }));
    if (!token || !checked.success) {
      return back(origin, 'error=verify');
    }
  }

  const parsed = enquirySchema.safeParse({
    name: field('name'),
    email: field('email'),
    organisation: field('organisation'),
    need: field('need'),
    size: field('size') || undefined,
    hrd: field('hrd') || undefined,
    phone: field('phone'),
    message: field('message'),
    from: field('from')
  });
  if (!parsed.success) return back(origin, 'error=invalid');
  const e = parsed.data;
  const fromTypesSite = origin === TYPES_SITE_ORIGIN;
  const site = fromTypesSite ? TYPES_SITE_HOST : 'drelijah.org';
  // drelijah.org pages are stored as a bare path (e.g. /prisma). Types pages
  // carry the hostname (e.g. types.drelijah.org/contact.html) so /admin can
  // list them. Type fields, including type_result_id, are kept only when
  // this post is from the types site and share_type is "1".
  const sourcePage = sourcePageFor(fromTypesSite, e.from, TYPES_SITE_HOST);
  const shared = sharedTypeFromForm(fromTypesSite, {
    shareType: field('share_type'),
    typeCode: field('type_code'),
    typeDetail: field('type_detail'),
    typeResultId: field('type_result_id')
  });

  try {
    const db = await getDb();
    await db
      .prepare(
        `INSERT INTO enquiries (name, email, organisation, need, size, hrd_corp,
           phone, message, source_page, notice_version, type_code, type_detail,
           type_result_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        e.name,
        e.email,
        e.organisation ?? null,
        e.need,
        e.size ?? null,
        e.hrd ?? null,
        e.phone ?? null,
        e.message ?? null,
        sourcePage ?? null,
        MAIN_SITE_NOTICE_VERSION,
        shared.typeCode,
        shared.typeDetail,
        shared.typeResultId
      )
      .run();
  } catch (error) {
    console.error(error);
    return back(origin, 'error=server');
  }

  const submittedAt = new Date().toLocaleString('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  await sendEnquiryEmail({
    name: e.name,
    email: e.email,
    organisation: e.organisation,
    need: e.need,
    needLabel: needs[e.need],
    size: e.size,
    sizeLabel: e.size ? sizes[e.size] : undefined,
    hrd: e.hrd,
    hrdLabel: e.hrd ? hrdCorp[e.hrd] : undefined,
    phone: e.phone,
    message: e.message,
    sourcePage,
    submittedAt,
    typeCode: shared.typeCode ?? undefined,
    typeDetail: shared.typeDetail ?? undefined,
    typeResultId: shared.typeResultId ?? undefined
  });

  await notifyOwner(
    [
      `New scoping-call request on ${site}`,
      `Name: ${e.name}`,
      `Email: ${e.email}`,
      e.phone && `Phone: ${e.phone}`,
      e.organisation && `Organisation: ${e.organisation}`,
      `Need: ${needs[e.need]}`,
      e.size && `Size: ${sizes[e.size]}`,
      e.hrd && `HRD Corp claimable: ${hrdCorp[e.hrd]}`,
      sourcePage && `From page: ${sourcePage}`,
      ...typeAlertLines(
        shared.typeCode,
        shared.typeDetail,
        shared.typeResultId
      ),
      e.message && `\n${e.message}`
    ]
      .filter(Boolean)
      .join('\n')
  );

  return back(origin, 'sent=1');
}

// JSON enquiry from ecstraining.com.my. Same contact fields as the drelijah.org
// form, plus site, company, headcount, locations, and service. Answers with
// JSON so the static site can read the result. Does not redirect.
async function postEcsEnquiry(request: Request, origin: string) {
  if (!isJsonContentType(request.headers.get('Content-Type'))) {
    return ecsResponse(origin, 415, 'invalid');
  }
  const limited = await readLimitedBody(request, ENQUIRY_JSON_MAX);
  if (!limited.ok) return ecsResponse(origin, limited.status, 'invalid');

  let payload: unknown;
  try {
    payload = JSON.parse(limited.text);
  } catch {
    return ecsResponse(origin, 400, 'invalid');
  }
  const strings = ecsJsonStrings(payload);
  if (!strings.ok) return ecsResponse(origin, 400, 'invalid');
  const field = (name: string) => strings.fields[name];

  if (
    field('website') ||
    (strings.started && Date.now() - strings.started < MIN_FILL_MS)
  ) {
    return ecsResponse(origin, 200);
  }

  const { env } = await getCloudflareContext({ async: true });
  const secret = (env as { TURNSTILE_SECRET?: string }).TURNSTILE_SECRET;
  if (secret) {
    const token = field('cf-turnstile-response') ?? '';
    const ip = request.headers.get('CF-Connecting-IP');
    const checked = await turnstileResult(secret, token, ip).catch(() => ({
      success: false,
      hostname: undefined
    }));
    if (!token || !checked.success || !ecsTurnstileHostOk(checked.hostname)) {
      return ecsResponse(origin, 400, 'verify');
    }
  }

  const ecs = parseEcsFields({
    site: field('site'),
    company: field('company'),
    service: field('service'),
    headcount: field('headcount'),
    locations: field('locations')
  });
  const parsed = enquirySchema.safeParse({
    name: field('name'),
    email: field('email'),
    organisation: field('organisation'),
    need: field('need'),
    size: field('size') || undefined,
    hrd: field('hrd') || undefined,
    phone: field('phone'),
    message: field('message'),
    from: field('from')
  });
  if (!ecs.ok || !parsed.success) return ecsResponse(origin, 400, 'invalid');
  const e = parsed.data;
  const sourcePage = ecsSourcePage(e.from);

  try {
    const db = await getDb();
    await db
      .prepare(
        `INSERT INTO enquiries (name, email, organisation, need, size, hrd_corp,
           phone, message, source_page, notice_version, type_code, type_detail,
           type_result_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        e.name,
        e.email,
        e.organisation ?? ecs.fields.company,
        e.need,
        e.size ?? null,
        e.hrd ?? null,
        e.phone ?? null,
        e.message ?? null,
        sourcePage,
        ECS_NOTICE_VERSION,
        null,
        null,
        null
      )
      .run();
  } catch (error) {
    console.error(error);
    return ecsResponse(origin, 500, 'server');
  }

  const submittedAt = new Date().toLocaleString('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    dateStyle: 'medium',
    timeStyle: 'short'
  });
  const letter = {
    name: e.name,
    email: e.email,
    phone: e.phone,
    company: ecs.fields.company,
    headcount: ecs.fields.headcount,
    locations: ecs.fields.locations,
    service: ecs.fields.service,
    organisation: e.organisation,
    need: e.need,
    needLabel: needs[e.need],
    size: e.size,
    sizeLabel: e.size ? sizes[e.size] : undefined,
    hrd: e.hrd,
    hrdLabel: e.hrd ? hrdCorp[e.hrd] : undefined,
    sourcePage,
    message: e.message,
    submittedAt
  };

  await sendEnquiryEmail({ ...letter, site: 'ecs' });
  await notifyOwner(ecsAlertLines(letter).join('\n'));
  return ecsResponse(origin, 200);
}
