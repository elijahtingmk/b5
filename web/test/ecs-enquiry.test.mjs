import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ECS_COMPANY_MAX,
  ECS_ENQUIRY_EMAIL,
  ECS_HEADCOUNT_MAX,
  ECS_LOCATIONS_MAX,
  ECS_SERVICE_MAX,
  ECS_SITE_ORIGINS,
  ECS_TURNSTILE_HOSTS,
  allowedOrigins,
  ecsAlertLines,
  ecsEnquiryBody,
  ecsEnquirySubject,
  ecsJsonStrings,
  ecsSourcePage,
  ecsTurnstileHostOk,
  enquiryCors,
  enquiryRelayPayload,
  isEcsOrigin,
  parseEcsFields
} from '../src/config/enquiry.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const allowed = [
  'https://drelijah.org',
  'https://www.drelijah.org',
  'https://types.drelijah.org',
  'https://ecstraining.com.my',
  'https://www.ecstraining.com.my'
];

test('enquiry CORS echoes only the existing origins and the two ECS origins', () => {
  assert.deepEqual(allowedOrigins, allowed);
  for (const origin of allowed) {
    const headers = enquiryCors(origin);
    assert.equal(headers['Access-Control-Allow-Origin'], origin);
    assert.match(headers['Access-Control-Allow-Methods'], /POST/);
    assert.match(headers['Access-Control-Allow-Methods'], /OPTIONS/);
    assert.equal(headers['Access-Control-Allow-Headers'], 'Content-Type');
    assert.equal(headers['Vary'], 'Origin');
    assert.equal(JSON.stringify(headers).includes('*'), false);
  }
  for (const origin of [
    null,
    '',
    'http://ecstraining.com.my',
    'https://ecstraining.com.my.evil.com',
    'https://elijahtingmk.github.io',
    'https://ecs.drelijah.org',
    'https://evil.example'
  ]) {
    assert.equal(enquiryCors(origin), null);
  }
  assert.equal(isEcsOrigin('https://ecstraining.com.my'), true);
  assert.equal(isEcsOrigin('https://www.ecstraining.com.my'), true);
  assert.equal(isEcsOrigin('https://drelijah.org'), false);
  assert.deepEqual(ECS_SITE_ORIGINS.slice(), [
    'https://ecstraining.com.my',
    'https://www.ecstraining.com.my'
  ]);
});

test('ECS fields accept site ecs and reject anything over the length limits', () => {
  const parsed = parseEcsFields({
    site: ' ecs ',
    company: '  Northwind Sdn Bhd  ',
    service: ' Workplace Resilience ',
    headcount: ' 120 ',
    locations: ' Kuching, Sibu '
  });
  assert.deepEqual(parsed, {
    ok: true,
    fields: {
      company: 'Northwind Sdn Bhd',
      service: 'Workplace Resilience',
      headcount: '120',
      locations: 'Kuching, Sibu'
    }
  });
  assert.deepEqual(
    parseEcsFields({
      site: 'ecs',
      company: 'Northwind',
      service: 'Earned Leadership'
    }),
    {
      ok: true,
      fields: { company: 'Northwind', service: 'Earned Leadership' }
    }
  );

  for (const input of [
    { company: 'Northwind', service: 'Half-day' },
    { site: 'ECS', company: 'Northwind', service: 'Half-day' },
    { site: 'drelijah', company: 'Northwind', service: 'Half-day' },
    { site: 'ecs', company: '   ', service: 'Half-day' },
    { site: 'ecs', company: 'Northwind', service: '' },
    { site: 'ecs', service: 'Half-day' },
    { site: 'ecs', company: 'Northwind' },
    {
      site: 'ecs',
      company: 'x'.repeat(ECS_COMPANY_MAX + 1),
      service: 'Half-day'
    },
    {
      site: 'ecs',
      company: 'Northwind',
      service: 'y'.repeat(ECS_SERVICE_MAX + 1)
    },
    {
      site: 'ecs',
      company: 'Northwind',
      service: 'Half-day',
      headcount: 'z'.repeat(ECS_HEADCOUNT_MAX + 1)
    },
    {
      site: 'ecs',
      company: 'Northwind',
      service: 'Half-day',
      locations: 'z'.repeat(ECS_LOCATIONS_MAX + 1)
    }
  ]) {
    assert.deepEqual(parseEcsFields(input), { ok: false });
  }

  assert.equal(
    parseEcsFields({
      site: 'ecs',
      company: 'x'.repeat(ECS_COMPANY_MAX),
      service: 'y'.repeat(ECS_SERVICE_MAX),
      headcount: '',
      locations: '   '
    }).ok,
    true
  );
});

test('ECS JSON keeps strings and drops a non-object body', () => {
  const parsed = ecsJsonStrings({
    site: 'ecs',
    name: 'Aina',
    email: 'aina@example.com',
    company: 'Northwind',
    service: 'Half-day',
    started: 1700000000000,
    extra: 'ignored'
  });
  assert.equal(parsed.ok, true);
  assert.equal(parsed.fields.company, 'Northwind');
  assert.equal(parsed.fields.website, undefined);
  assert.equal(parsed.started, 1700000000000);

  const asText = ecsJsonStrings({ site: 'ecs', started: '1700000000000' });
  assert.equal(asText.ok, true);
  assert.equal(asText.started, 1700000000000);

  for (const value of [
    null,
    [],
    'ecs',
    { company: 120 },
    { headcount: 30 },
    { site: 'ecs', started: true }
  ]) {
    assert.deepEqual(ecsJsonStrings(value), { ok: false });
  }
});

test('ECS mail uses the public inbox, the service subject, and the new fields', () => {
  assert.equal(ECS_ENQUIRY_EMAIL, 'info@ecstraining.com.my');
  assert.equal(
    ecsEnquirySubject('Workplace Resilience', 'Northwind'),
    'ECS website enquiry: Workplace Resilience \u2013 Northwind'
  );
  assert.equal(
    ecsEnquirySubject('Half-day\nBcc: x', 'Acme'),
    'ECS website enquiry: Half-day Bcc: x \u2013 Acme'
  );
  assert.equal(
    ecsEnquirySubject('s'.repeat(ECS_SERVICE_MAX), 'c'.repeat(ECS_COMPANY_MAX))
      .length,
    200
  );

  const body = ecsEnquiryBody({
    name: 'Aina Rahman',
    email: 'aina@example.com',
    phone: '+60123456789',
    company: 'Northwind Sdn Bhd',
    headcount: '120',
    locations: 'Kuching, Sibu',
    service: 'Workplace Resilience half-day',
    organisation: 'Northwind Holdings',
    needLabel: 'PRisMA compliance (Stage I / II / III)',
    submittedAt: '7 Dec 2026, 08:00',
    message: 'Need a quote'
  });
  for (const line of [
    'Company: Northwind Sdn Bhd',
    'Headcount: 120',
    'Locations: Kuching, Sibu',
    'Service: Workplace Resilience half-day',
    'Organisation: Northwind Holdings',
    'Need a quote'
  ]) {
    assert.match(body, new RegExp(line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.equal(body.includes('Company: Northwind Sdn Bhd\n'), true);

  const sameOrg = ecsEnquiryBody({
    name: 'Aina',
    email: 'aina@example.com',
    company: 'Northwind',
    service: 'Half-day',
    organisation: 'Northwind',
    needLabel: 'Not sure yet',
    submittedAt: '7 Dec 2026, 08:00'
  });
  assert.equal(sameOrg.includes('Organisation:'), false);

  const alert = ecsAlertLines({
    name: 'Aina',
    email: 'aina@example.com',
    company: 'Northwind',
    headcount: '120',
    locations: 'Sibu',
    service: 'Half-day',
    needLabel: 'Not sure yet',
    message: 'Hello'
  }).join('\n');
  assert.match(alert, /New enquiry on ecstraining.com.my/);
  assert.match(alert, /Company: Northwind/);
  assert.match(alert, /Headcount: 120/);
  assert.match(alert, /Locations: Sibu/);
  assert.match(alert, /Service: Half-day/);
  assert.match(alert, /\nHello/);

  assert.equal(
    ecsSourcePage('/courses/earned-leadership'),
    'ecstraining.com.my/courses/earned-leadership'
  );
  assert.equal(ecsSourcePage('career-direct'), 'ecstraining.com.my/');
  assert.equal(ecsSourcePage(undefined), 'ecstraining.com.my/');
});

test('the relay payload gains a to address only for ECS', () => {
  const drelijah = enquiryRelayPayload({
    token: 'not-a-real-token',
    subject: 'New enquiry: Northwind',
    body: 'Name: Aina',
    replyTo: 'aina@example.com'
  });
  assert.deepEqual(Object.keys(drelijah), [
    'token',
    'subject',
    'body',
    'replyTo'
  ]);
  assert.equal('to' in drelijah, false);

  const ecs = enquiryRelayPayload({
    token: 'not-a-real-token',
    subject: 'ECS website enquiry: Half-day \u2013 Northwind',
    body: 'Company: Northwind',
    replyTo: 'aina@example.com',
    to: ECS_ENQUIRY_EMAIL
  });
  assert.equal(ecs.to, 'info@ecstraining.com.my');
  assert.deepEqual(Object.keys(ecs), [
    'token',
    'subject',
    'body',
    'replyTo',
    'to'
  ]);
});

test('Turnstile hostnames for ECS are the two site hosts only', () => {
  assert.deepEqual(ECS_TURNSTILE_HOSTS, [
    'ecstraining.com.my',
    'www.ecstraining.com.my'
  ]);
  assert.equal(ecsTurnstileHostOk('ecstraining.com.my'), true);
  assert.equal(ecsTurnstileHostOk('www.ecstraining.com.my'), true);
  assert.equal(ecsTurnstileHostOk('WWW.ECSTRAINING.COM.MY.'), true);
  assert.equal(ecsTurnstileHostOk('drelijah.org'), false);
  assert.equal(ecsTurnstileHostOk('types.drelijah.org'), false);
  assert.equal(ecsTurnstileHostOk(undefined), false);
  assert.equal(ecsTurnstileHostOk(''), false);
});

test('the enquiry route keeps ECS off the drelijah form path', () => {
  const route = readFileSync(
    join(root, 'src/app/api/enquiry/route.ts'),
    'utf8'
  );
  const notify = readFileSync(join(root, 'src/lib/notify.ts'), 'utf8');
  assert.match(route, /isEcsOrigin\(origin\)/);
  assert.match(route, /field\('site'\) \?\? ''\)\.trim\(\) === 'ecs'/);
  assert.match(route, /ecsTurnstileHostOk\(checked\.hostname\)/);
  assert.match(route, /sharedTypeFromForm\(fromTypesSite/);
  assert.match(notify, /to: ECS_ENQUIRY_EMAIL/);
  assert.match(notify, /data\.site === 'ecs'/);
  assert.equal(route.includes("Access-Control-Allow-Origin': '*'"), false);
  assert.equal(route.includes('Access-Control-Allow-Origin": "*"'), false);
  assert.equal(notify.includes(ECS_ENQUIRY_EMAIL), false);
});
