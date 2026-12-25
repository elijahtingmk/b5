// The contact forms on drelijah.org and types.drelijah.org post here, and
// ecstraining.com.my posts JSON with site "ecs". Option ids must match the
// values in contact.html on the drelijah.org sites.

// Version of the drelijah.org privacy notice shown beside the form; stored
// with each enquiry. Change it when that notice changes.
export const MAIN_SITE_NOTICE_VERSION = '2026-12-24';

// Stored on ECS rows so they are not recorded as the drelijah.org notice.
export const ECS_NOTICE_VERSION = 'ecs';

// Public inbox for ECS Training & Consultancy. The Apps Script relay must
// honour the `to` field for this address to receive the message.
export const ECS_ENQUIRY_EMAIL = 'info@ecstraining.com.my';

export const ECS_SITE_ORIGINS = [
  'https://ecstraining.com.my',
  'https://www.ecstraining.com.my'
] as const;

// Same limits as the matching drelijah.org fields: company like organisation,
// service like a short label, headcount like phone, locations like a page path.
export const ECS_COMPANY_MAX = 150;
export const ECS_SERVICE_MAX = 150;
export const ECS_HEADCOUNT_MAX = 80;
export const ECS_LOCATIONS_MAX = 200;

export const ECS_TURNSTILE_HOSTS = ECS_SITE_ORIGINS.map(
  (origin) => new URL(origin).host
);

export function isEcsOrigin(origin: string): boolean {
  return (ECS_SITE_ORIGINS as readonly string[]).includes(origin);
}

export const allowedOrigins = [
  'https://drelijah.org',
  'https://www.drelijah.org',
  'https://types.drelijah.org',
  ...ECS_SITE_ORIGINS
];

// The 16-type personality profile site. Enquiries from it are labelled with
// its hostname so they can be told apart from drelijah.org ones.
export const TYPES_SITE_ORIGIN = 'https://types.drelijah.org';
export const TYPES_SITE_HOST = new URL(TYPES_SITE_ORIGIN).host;

export const needs = {
  prisma: 'PRisMA compliance (Stage I / II / III)',
  resilience: 'Workplace Resilience training',
  leadership: 'Earned Leadership™',
  types16: '16-type personality profile',
  bigfive: 'Big Five assessment',
  coaching: '1:1 coaching',
  'career-direct': 'Career & Role-Fit Advisory (Career Direct®)',
  unsure: 'Not sure yet',
  // Current drelijah.org/contact options. Labels are accepted as posted
  // values, and the kebab-case ids match the existing form convention.
  'Earned Leadership 30-Day Decision Sprint':
    'Earned Leadership 30-Day Decision Sprint',
  'Earned Leadership Monthly Coaching Retainer':
    'Earned Leadership Monthly Coaching Retainer',
  'Big Five Leadership Debrief': 'Big Five Leadership Debrief',
  // Previous contact-form label. Still accepted so a cached drelijah.org
  // form does not fail; stored and emailed under the current offer name.
  'WPB5 Leadership Debrief': 'Big Five Leadership Debrief',
  'Career Direction (Working Adult)': 'Career Direction (Working Adult)',
  'Career Direction (Student / Young Adult)':
    'Career Direction (Student / Young Adult)',
  'Employer training / PRisMA (ECS)': 'Employer training / PRisMA (ECS)',
  'Not sure': 'Not sure',
  'earned-leadership-sprint': 'Earned Leadership 30-Day Decision Sprint',
  'earned-leadership-retainer': 'Earned Leadership Monthly Coaching Retainer',
  'big-five-debrief': 'Big Five Leadership Debrief',
  'wpb5-debrief': 'Big Five Leadership Debrief',
  'career-direction-adult': 'Career Direction (Working Adult)',
  'career-direction-student': 'Career Direction (Student / Young Adult)',
  'employer-training': 'Employer training / PRisMA (ECS)',
  'not-sure': 'Not sure'
} as const;

export const sizes = {
  me: 'Just me (coaching)',
  'under-30': 'Under 30',
  '30-100': '30–100',
  '100-500': '100–500',
  '500-plus': '500+'
} as const;

export const hrdCorp = { yes: 'Yes', no: 'No', unsure: 'Not sure' } as const;

// JSON body cap for POST /api/enquiry from ECS. The longest accepted message
// is 2000 characters; this leaves room for the other fields.
export const ENQUIRY_JSON_MAX = 32768;

const ECS_JSON_FIELDS = [
  'name',
  'email',
  'organisation',
  'need',
  'size',
  'hrd',
  'phone',
  'message',
  'from',
  'site',
  'company',
  'headcount',
  'locations',
  'service',
  'website',
  'cf-turnstile-response'
] as const;

// CORS for /api/enquiry. The origin is echoed only when it is on the
// allowlist. Any other Origin, including a missing one, gets no headers.
export function enquiryCors(
  origin: string | null
): Record<string, string> | null {
  if (!origin || !(allowedOrigins as readonly string[]).includes(origin)) {
    return null;
  }
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    'Cache-Control': 'no-store'
  };
}

export type EcsJsonFields = {
  fields: Record<string, string | undefined>;
  started: number;
};

// Accepts a JSON object. Every known field must be a string when present.
// `started` may be a number (milliseconds) or a numeric string. Anything else
// is rejected. Unknown keys are ignored.
export function ecsJsonStrings(
  value: unknown
): ({ ok: true } & EcsJsonFields) | { ok: false } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false };
  }
  const body = value as Record<string, unknown>;
  const fields: Record<string, string | undefined> = {};
  for (const name of ECS_JSON_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(body, name)) {
      fields[name] = undefined;
      continue;
    }
    // Copy before the typeof check. Indexed access is not narrowed when the
    // key is a variable, so assigning body[name] afterwards stays `unknown`.
    const raw = body[name];
    if (typeof raw !== 'string') return { ok: false };
    fields[name] = raw;
  }

  let started = Number.NaN;
  if (Object.prototype.hasOwnProperty.call(body, 'started')) {
    const raw = body.started;
    if (typeof raw === 'number' && Number.isFinite(raw)) started = raw;
    else if (typeof raw === 'string') started = Number(raw);
    else return { ok: false };
  }
  return { ok: true, fields, started };
}

export type EcsEnquiryFields = {
  company: string;
  service: string;
  headcount?: string;
  locations?: string;
};

function limitedOptional(
  value: string | undefined,
  max: number
): string | undefined | null {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (trimmed.length > max) return null;
  return trimmed || undefined;
}

// site must be the string "ecs". company and service are required. headcount
// and locations are optional. Over-long values are rejected, not truncated.
export function parseEcsFields(input: {
  site?: string;
  company?: string;
  service?: string;
  headcount?: string;
  locations?: string;
}): { ok: true; fields: EcsEnquiryFields } | { ok: false } {
  if ((input.site ?? '').trim() !== 'ecs') return { ok: false };
  const company = (input.company ?? '').trim();
  const service = (input.service ?? '').trim();
  if (!company || company.length > ECS_COMPANY_MAX) return { ok: false };
  if (!service || service.length > ECS_SERVICE_MAX) return { ok: false };
  const headcount = limitedOptional(input.headcount, ECS_HEADCOUNT_MAX);
  const locations = limitedOptional(input.locations, ECS_LOCATIONS_MAX);
  if (headcount === null || locations === null) return { ok: false };
  return {
    ok: true,
    fields: {
      company,
      service,
      ...(headcount ? { headcount } : {}),
      ...(locations ? { locations } : {})
    }
  };
}

export function ecsEnquirySubject(service: string, company: string): string {
  const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();
  return `ECS website enquiry: ${oneLine(service)} \u2013 ${oneLine(company)}`.slice(
    0,
    200
  );
}

export function ecsSourcePage(from: string | undefined): string {
  const path = from?.startsWith('/') ? from : undefined;
  return `ecstraining.com.my${path ?? '/'}`;
}

// True only for a token siteverify says was solved on an ECS hostname.
export function ecsTurnstileHostOk(hostname: string | undefined): boolean {
  const host = (hostname ?? '').trim().toLowerCase().replace(/\.$/, '');
  return (ECS_TURNSTILE_HOSTS as readonly string[]).includes(host);
}

type EcsLetter = {
  name: string;
  email: string;
  phone?: string;
  company: string;
  headcount?: string;
  locations?: string;
  service: string;
  organisation?: string;
  needLabel: string;
  sizeLabel?: string;
  hrdLabel?: string;
  sourcePage?: string;
  message?: string;
};

function organisationLine(data: EcsLetter): string | undefined {
  const organisation = data.organisation?.trim();
  if (!organisation || organisation === data.company) return undefined;
  return `Organisation: ${data.organisation}`;
}

export function ecsEnquiryBody(
  data: EcsLetter & { submittedAt: string }
): string {
  return [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    data.phone && `Phone: ${data.phone}`,
    `Company: ${data.company}`,
    data.headcount && `Headcount: ${data.headcount}`,
    data.locations && `Locations: ${data.locations}`,
    `Service: ${data.service}`,
    organisationLine(data),
    `Need: ${data.needLabel}`,
    data.sizeLabel && `Size: ${data.sizeLabel}`,
    data.hrdLabel && `HRD Corp claimable: ${data.hrdLabel}`,
    data.sourcePage && `From page: ${data.sourcePage}`,
    `Submitted: ${data.submittedAt}`,
    '',
    data.message && data.message,
    '',
    'Admin: https://big5.drelijah.org/admin'
  ]
    .filter(Boolean)
    .join('\n');
}

export function ecsAlertLines(data: EcsLetter): string[] {
  return [
    'New enquiry on ecstraining.com.my',
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    data.phone && `Phone: ${data.phone}`,
    `Company: ${data.company}`,
    data.headcount && `Headcount: ${data.headcount}`,
    data.locations && `Locations: ${data.locations}`,
    `Service: ${data.service}`,
    organisationLine(data),
    `Need: ${data.needLabel}`,
    data.sizeLabel && `Size: ${data.sizeLabel}`,
    data.hrdLabel && `HRD Corp claimable: ${data.hrdLabel}`,
    data.sourcePage && `From page: ${data.sourcePage}`,
    data.message && `\n${data.message}`
  ].filter((line): line is string => Boolean(line));
}

// JSON posted to the Google Apps Script relay. `to` is included only when
// the caller sets it (ECS). Omitting it keeps the previous payload.
export function enquiryRelayPayload(params: {
  token: string;
  subject: string;
  body: string;
  replyTo?: string;
  to?: string;
}): Record<string, string> {
  const payload: Record<string, string> = {
    token: params.token,
    subject: params.subject,
    body: params.body
  };
  if (params.replyTo) payload.replyTo = params.replyTo;
  if (params.to) payload.to = params.to;
  return payload;
}
