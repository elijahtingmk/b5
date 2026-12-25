import assert from 'node:assert/strict';
import { test } from 'node:test';
import { needs } from '../src/config/enquiry.ts';

const existing = [
  'prisma',
  'resilience',
  'leadership',
  'types16',
  'bigfive',
  'coaching',
  'career-direct',
  'unsure'
];

const currentContact = [
  'Earned Leadership 30-Day Decision Sprint',
  'Earned Leadership Monthly Coaching Retainer',
  'Big Five Leadership Debrief',
  'Career Direction (Working Adult)',
  'Career Direction (Student / Young Adult)',
  'Employer training / PRisMA (ECS)',
  'Not sure'
];

// Option values in drelijah.org/contact.html. A value missing from `needs`
// makes the Worker reject the whole enquiry.
const contactValues = [
  'earned-leadership-sprint',
  'earned-leadership-retainer',
  'big-five-debrief',
  'wpb5-debrief',
  'career-direction-adult',
  'career-direction-student',
  'unsure'
];

test('enquiry needs accept every option value posted by the contact page', () => {
  for (const value of contactValues) {
    assert.ok(Object.hasOwn(needs, value), value);
  }
});

test('enquiry needs keep the previous options and accept the current contact options', () => {
  for (const id of existing) {
    assert.equal(typeof needs[id], 'string', id);
    assert.ok(needs[id].length > 0, id);
  }
  for (const label of currentContact) {
    assert.equal(needs[label], label);
  }
});

test('legacy WPB5 contact values still resolve to the current debrief label', () => {
  assert.equal(needs['WPB5 Leadership Debrief'], 'Big Five Leadership Debrief');
  assert.equal(needs['wpb5-debrief'], 'Big Five Leadership Debrief');
  assert.equal(needs['big-five-debrief'], 'Big Five Leadership Debrief');
});
