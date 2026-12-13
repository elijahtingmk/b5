'use server';

import { getDb, newId } from '@/db';
import { B5Error, DbResult, Feedback } from '@/types';
import { leadSchema, testSchema } from '@/schemas';
import {
  NOTICE_VERSION,
  contactConsentText,
  resultConsentText
} from '@/config/consent';
import { validId } from '@/lib/helpers';
import { notifyOwner, sendOwnerEmail } from '@/lib/notify';
import { feedbackEmail } from '@/lib/feedback-email';
import { leadRoles } from '@/config/consent';
import calculateScore from '@bigfive-org/score';
import generateResult, {
  getInfo,
  Language,
  Domain
} from '@bigfive-org/results';

const resultLanguages = getInfo().languages;

export type Report = {
  id: string;
  timestamp: number;
  availableLanguages: Language[];
  language: string;
  results: Domain[];
};

export async function getTestResult(
  id: string,
  language?: string
): Promise<Report | undefined> {
  'use server';
  try {
    const normalizedId = id.toLowerCase();
    const db = await getDb();
    const report = validId(normalizedId)
      ? await db
          .prepare(
            'SELECT id, lang, date_stamp, answers FROM results WHERE id = ?'
          )
          .bind(normalizedId)
          .first<{
            id: string;
            lang: string;
            date_stamp: string;
            answers: string;
          }>()
      : null;
    if (!report) {
      console.error(`The test results with id ${id} are not found!`);
      throw new B5Error({
        name: 'NotFoundError',
        message: `The test results with id ${id} is not found in the database!`
      });
    }
    const selectedLanguage =
      language ||
      (!!resultLanguages.find((l) => l.id == report.lang) ? report.lang : 'en');
    const scores = calculateScore({ answers: JSON.parse(report.answers) });
    const results = generateResult({ lang: selectedLanguage, scores });
    return {
      id: report.id,
      timestamp: Date.parse(report.date_stamp),
      availableLanguages: resultLanguages,
      language: selectedLanguage,
      results
    };
  } catch (error) {
    if (error instanceof B5Error) {
      throw error;
    }
    console.error(error);
    throw new Error('Something wrong happend. Failed to get test result!');
  }
}

export async function saveTest(testResult: DbResult) {
  'use server';
  try {
    const test = testSchema.parse(testResult);
    const id = newId();
    const db = await getDb();
    await db
      .prepare(
        `INSERT INTO results (id, test_id, lang, invalid, time_elapsed, date_stamp, answers)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        test.testId,
        test.lang,
        test.invalid ? 1 : 0,
        Math.round(test.timeElapsed),
        test.dateStamp.toISOString(),
        JSON.stringify(test.answers)
      )
      .run();
    return { id };
  } catch (error) {
    console.error(error);
    throw new B5Error({
      name: 'SavingError',
      message: 'Failed to save test result!'
    });
  }
}

export type FeebackState = {
  message: string;
  type: 'error' | 'success';
};

export async function saveFeedback(
  prevState: FeebackState,
  formData: FormData
): Promise<FeebackState> {
  'use server';
  const feedback: Feedback = {
    name: String(formData.get('name')),
    email: String(formData.get('email')),
    message: String(formData.get('message'))
  };
  try {
    const db = await getDb();
    await db
      .prepare('INSERT INTO feedback (name, email, message) VALUES (?, ?, ?)')
      .bind(
        feedback.name.slice(0, 200),
        feedback.email.slice(0, 200),
        feedback.message.slice(0, 5000)
      )
      .run();
    await notifyOwner(
      [
        'New feedback on big5.drelijah.org',
        `Name: ${feedback.name.slice(0, 200)}`,
        `Email: ${feedback.email.slice(0, 200)}`,
        '',
        feedback.message.slice(0, 1500)
      ].join('\n')
    );
    const submittedAt = new Date().toLocaleString('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      dateStyle: 'medium',
      timeStyle: 'short'
    });
    await sendOwnerEmail(feedbackEmail(feedback, submittedAt));
    return {
      message: 'Sent successfully!',
      type: 'success'
    };
  } catch (error) {
    return {
      message: 'Error sending feedback!',
      type: 'error'
    };
  }
}

export type LeadState = {
  status: 'idle' | 'success' | 'error';
  message: string;
};

export async function saveLead(
  prevState: LeadState,
  formData: FormData
): Promise<LeadState> {
  'use server';
  // Hidden field that people never see; bots that fill every input do.
  if (formData.get('website')) {
    return { status: 'success', message: 'Thank you.' };
  }
  const parsed = leadSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    role: formData.get('role') || undefined,
    locale: formData.get('locale') || undefined,
    contactConsent: formData.get('contactConsent') === 'on',
    shareResult: formData.get('shareResult') === 'on',
    resultTest: formData.get('resultTest') || undefined,
    resultId: formData.get('resultId') || undefined
  });
  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Please enter your name and a valid email, and tick the box.'
    };
  }
  const lead = parsed.data;
  const shareResult = lead.shareResult && !!lead.resultId;
  try {
    const db = await getDb();
    await db
      .prepare(
        `INSERT INTO leads (name, email, role, locale, contact_consent_text,
           result_id, result_test, result_consent_text, notice_version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        lead.name,
        lead.email,
        lead.role ?? null,
        lead.locale ?? null,
        contactConsentText,
        shareResult ? lead.resultId : null,
        shareResult ? lead.resultTest : null,
        shareResult ? resultConsentText : null,
        NOTICE_VERSION
      )
      .run();
    const roleLabel =
      leadRoles.find((role) => role.id === lead.role)?.label ?? 'Not given';
    const testLabel =
      lead.resultTest === 'riasec' ? 'Career interests' : 'Big Five';
    await notifyOwner(
      [
        `New enquiry on big5.drelijah.org (${testLabel})`,
        `Name: ${lead.name}`,
        `Email: ${lead.email}`,
        `Role: ${roleLabel}`,
        `Result shared: ${shareResult ? `yes (${lead.resultId})` : 'no'}`
      ].join('\n')
    );

    const submittedAt = new Date().toLocaleString('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      dateStyle: 'medium',
      timeStyle: 'short'
    });
    const strip = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
    const subjectPrefix =
      lead.resultTest === 'riasec'
        ? 'New Career Interests enquiry'
        : 'New Big Five enquiry';
    const subject = strip(`${subjectPrefix}: ${lead.name}`).slice(0, 200);
    const resultUrl = shareResult
      ? `https://big5.drelijah.org/${lead.resultTest === 'riasec' ? 'riasec' : lead.locale || 'en'}/result/${lead.resultId}`
      : undefined;
    const bodyLines = [
      `Name: ${lead.name}`,
      `Email: ${lead.email}`,
      `Role: ${roleLabel}`,
      `Result shared: ${shareResult ? 'yes' : 'no'}`,
      shareResult && `Result ID: ${lead.resultId}`,
      resultUrl && `Result: ${resultUrl}`,
      `Language: ${lead.locale || 'not recorded'}`,
      `Submitted: ${submittedAt}`,
      '',
      'Admin: https://big5.drelijah.org/admin'
    ]
      .filter(Boolean)
      .join('\n');
    await sendOwnerEmail({
      subject,
      body: bodyLines,
      replyTo: lead.email
    });

    return {
      status: 'success',
      message: 'Thank you. Elijah will be in touch by email.'
    };
  } catch (error) {
    console.error(error);
    return {
      status: 'error',
      message:
        'Sorry, that did not go through. Please email elijah@drelijah.org.'
    };
  }
}
