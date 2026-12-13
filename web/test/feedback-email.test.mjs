import assert from 'node:assert/strict';
import { test } from 'node:test';
import { feedbackEmail } from '../src/lib/feedback-email.ts';

test('feedback email has a one-line subject, the message and a reply-to', () => {
  const mail = feedbackEmail(
    { name: 'Ana\nLee', email: 'ana@example.com', message: 'Hello there' },
    '13 Dec 2026, 14:10'
  );
  assert.equal(mail.subject, 'New big5 feedback: Ana Lee');
  assert.match(mail.body, /^Name: Ana Lee$/m);
  assert.match(mail.body, /^Email: ana@example.com$/m);
  assert.match(mail.body, /^Submitted: 13 Dec 2026, 14:10$/m);
  assert.match(mail.body, /Hello there/);
  assert.equal(mail.replyTo, 'ana@example.com');
});

test('feedback email skips reply-to for a blank or bad address', () => {
  assert.equal(
    feedbackEmail({ name: '', email: 'not an email', message: 'x' }, 'now')
      .replyTo,
    undefined
  );
  const blank = feedbackEmail({ name: '', email: '', message: 'x' }, 'now');
  assert.equal(blank.subject, 'New big5 feedback: No name');
  assert.match(blank.body, /^Email: Not given$/m);
});
