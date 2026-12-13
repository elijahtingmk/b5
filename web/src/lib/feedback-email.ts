// Builds the owner email for the About-page feedback form, in the same plain
// style as the result-page enquiry email. The Telegram alert is unchanged.
export function feedbackEmail(
  feedback: { name: string; email: string; message: string },
  submittedAt: string
): { subject: string; body: string; replyTo?: string } {
  const strip = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
  const name = strip(feedback.name.slice(0, 200)) || 'No name';
  const email = strip(feedback.email.slice(0, 200));
  const subject = strip(`New big5 feedback: ${name}`).slice(0, 200);
  const body = [
    `Name: ${name}`,
    `Email: ${email || 'Not given'}`,
    'From page: big5.drelijah.org/about',
    `Submitted: ${submittedAt}`,
    '',
    feedback.message.slice(0, 5000),
    '',
    'Admin: https://big5.drelijah.org/admin'
  ].join('\n');
  // Only set Reply-To when the address looks like one.
  const replyTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
  return { subject, body, replyTo };
}
