import { getCloudflareContext } from '@opennextjs/cloudflare';
import {
  ECS_ENQUIRY_EMAIL,
  ecsEnquiryBody,
  ecsEnquirySubject,
  enquiryRelayPayload
} from '@/config/enquiry';
import { typeAlertLines } from '@/lib/type-share';

type NotifyEnv = {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  ENQUIRY_EMAIL_RELAY_URL?: string;
  ENQUIRY_EMAIL_RELAY_TOKEN?: string;
};

export async function sendTelegram(
  token: string,
  chatId: string,
  text: string,
  apiBase = 'https://api.telegram.org'
): Promise<void> {
  const response = await fetch(`${apiBase}/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Plain text (no parse_mode) so names and messages never need escaping.
    body: JSON.stringify({
      chat_id: chatId,
      text: text.slice(0, 4000),
      disable_web_page_preview: true
    })
  });
  if (!response.ok) {
    throw new Error(
      `Telegram responded ${response.status}: ${await response.text()}`
    );
  }
}

// Sends a Telegram message to the site owner if TELEGRAM_BOT_TOKEN and
// TELEGRAM_CHAT_ID are set as Worker secrets; otherwise does nothing.
// Never throws: the submission is already saved, and a failed alert must not
// turn into an error for the visitor.
export async function notifyOwner(text: string): Promise<void> {
  try {
    const { env, ctx } = await getCloudflareContext({ async: true });
    const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } =
      env as NotifyEnv;
    if (!token || !chatId) return;
    const send = sendTelegram(token, chatId, text).catch((error) =>
      console.error('Telegram notification failed', error)
    );
    // Let the response go out without waiting for Telegram.
    if (ctx?.waitUntil) ctx.waitUntil(send);
    else await send;
  } catch (error) {
    console.error('Telegram notification failed', error);
  }
}

// Sends an email via Google Apps Script relay if ENQUIRY_EMAIL_RELAY_URL and
// ENQUIRY_EMAIL_RELAY_TOKEN are set as Worker secrets; otherwise does nothing.
// Never throws: the submission is already saved, and a failed alert must not
// turn into an error for the visitor.
export async function sendOwnerEmail(params: {
  subject: string;
  body: string;
  replyTo?: string;
  // Set only for ECS. The relay's default recipient is unchanged when omitted.
  to?: string;
}): Promise<void> {
  try {
    const { env, ctx } = await getCloudflareContext({ async: true });
    const {
      ENQUIRY_EMAIL_RELAY_URL: relayUrl,
      ENQUIRY_EMAIL_RELAY_TOKEN: relayToken
    } = env as NotifyEnv;
    if (!relayUrl || !relayToken) return;

    const send = (async () => {
      try {
        const response = await fetch(relayUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            enquiryRelayPayload({
              token: relayToken,
              subject: params.subject,
              body: params.body,
              replyTo: params.replyTo,
              to: params.to
            })
          ),
          redirect: 'follow'
        });

        if (!response.ok) {
          const body = await response.text().catch(() => '<unreadable>');
          console.error(
            `Email relay responded ${response.status}: ${body.slice(0, 500)}`
          );
        } else {
          const result = (await response.json().catch(() => ({}))) as {
            ok?: boolean;
          };
          if (!result.ok) {
            console.error('Email relay returned success but ok !== true');
          }
        }
      } catch (error) {
        console.error('Email notification failed', error);
      }
    })();

    // Let the response go out without waiting for the email relay.
    if (ctx?.waitUntil) ctx.waitUntil(send);
    else await send;
  } catch (error) {
    console.error('Email notification failed', error);
  }
}

export type EnquiryEmailData = {
  name: string;
  email: string;
  organisation?: string;
  need: string;
  needLabel: string;
  size?: string;
  sizeLabel?: string;
  hrd?: string;
  hrdLabel?: string;
  phone?: string;
  message?: string;
  sourcePage?: string;
  submittedAt: string;
  // Set only when the person opted in on types.drelijah.org.
  typeCode?: string;
  typeDetail?: string;
  typeResultId?: string;
  // Set together for an enquiry from ecstraining.com.my.
  site?: 'ecs';
  company?: string;
  headcount?: string;
  locations?: string;
  service?: string;
};

// Sends an email via Google Apps Script relay if ENQUIRY_EMAIL_RELAY_URL and
// ENQUIRY_EMAIL_RELAY_TOKEN are set as Worker secrets; otherwise does nothing.
// Never throws: the submission is already saved, and a failed alert must not
// turn into an error for the visitor.
export async function sendEnquiryEmail(data: EnquiryEmailData): Promise<void> {
  if (data.site === 'ecs' && data.company && data.service) {
    // `to` asks the relay to deliver this message to the ECS inbox instead of
    // its drelijah.org recipient. The assistant-inbox copy is applied by the
    // relay, not here. Callers that omit site keep the previous subject, body,
    // and payload (no `to`).
    await sendOwnerEmail({
      subject: ecsEnquirySubject(data.service, data.company),
      body: ecsEnquiryBody({
        name: data.name,
        email: data.email,
        phone: data.phone,
        company: data.company,
        headcount: data.headcount,
        locations: data.locations,
        service: data.service,
        organisation: data.organisation,
        needLabel: data.needLabel,
        sizeLabel: data.sizeLabel,
        hrdLabel: data.hrdLabel,
        sourcePage: data.sourcePage,
        message: data.message,
        submittedAt: data.submittedAt
      }),
      replyTo: data.email,
      to: ECS_ENQUIRY_EMAIL
    });
    return;
  }

  const strip = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
  const orgOrName = data.organisation?.trim() || data.name;
  const subjectPrefix =
    data.need === 'prisma' ? 'New PRisMA enquiry' : 'New enquiry';
  const subject = strip(`${subjectPrefix}: ${orgOrName}`).slice(0, 200);

  const bodyLines = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    data.phone && `Phone: ${data.phone}`,
    data.organisation && `Organisation: ${data.organisation}`,
    `Need: ${data.needLabel}`,
    data.sizeLabel && `Size: ${data.sizeLabel}`,
    data.hrdLabel && `HRD Corp claimable: ${data.hrdLabel}`,
    data.sourcePage && `From page: ${data.sourcePage}`,
    ...typeAlertLines(data.typeCode, data.typeDetail, data.typeResultId),
    `Submitted: ${data.submittedAt}`,
    '',
    data.message && data.message,
    '',
    'Admin: https://big5.drelijah.org/admin'
  ]
    .filter(Boolean)
    .join('\n');

  await sendOwnerEmail({
    subject,
    body: bodyLines,
    replyTo: data.email
  });
}
