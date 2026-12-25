import { notFound } from 'next/navigation';
import { Report, getTestResult } from '@/actions';
import { Snippet } from '@nextui-org/snippet';
import { useTranslations } from 'next-intl';
import { title } from '@/components/primitives';
import { DomainPage } from './domain';
import { Domain } from '@bigfive-org/results';
import { pageMeta } from '@/lib/page-meta';
import { BarChart } from '@/components/bar-chart';
import { Link } from '@/navigation';
import { ReportLanguageSwitch } from './report-language-switch';
import { Alert } from '@/components/alert';
import { supportEmail } from '@/config/site';
import ShareBar from '@/components/share-bar';
import { DomainTabs } from './domain-tabs';
import { LeadForm } from './lead-form';
import { Chip } from '@nextui-org/react';
import { PaidBookingCta } from '@/components/paid-booking-cta';
import {
  bigFiveDebriefDetailsUrl,
  bigFiveDebriefWhatsApp,
  careerDirectDetailsUrl,
  careerDirectionWhatsApp,
  earnedLeadershipUrl
} from '@/config/booking';

export async function generateMetadata(props: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await props.params;

  return pageMeta({
    locale,
    path: `/result/${id}`,
    title: 'Your Big Five result',
    description:
      'Your Big Five personality snapshot. Keep the result ID to open this page again.',
    noindex: true
  });
}

interface ResultPageParams {
  params: Promise<{ id: string; locale: string }>;
  searchParams: Promise<{ lang: string; showExpanded?: boolean }>;
}

export default async function ResultPage(props: ResultPageParams) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  let report;

  try {
    report = await getTestResult(params.id.substring(0, 24), searchParams.lang);
  } catch (error) {
    // Unknown or malformed IDs are a 404, not a server error.
    if (error instanceof Error && error.name === 'NotFoundError') notFound();
    throw new Error('Could not retrieve report');
  }

  if (!report)
    return (
      <Alert title='Could not retrive report'>
        <>
          <p>We could not retrive the following id {params.id}.</p>
          <p>Please check that it is correct or contact us at {supportEmail}</p>
        </>
      </Alert>
    );

  return (
    <Results
      report={report}
      showExpanded={searchParams.showExpanded}
      locale={params.locale}
    />
  );
}

interface ResultsProps {
  report: Report;
  showExpanded?: boolean;
  locale: string;
}

const Results = ({ report, showExpanded, locale }: ResultsProps) => {
  const t = useTranslations('results');

  return (
    <>
      <div className='flex'>
        <div className='flex-grow'>
          <ReportLanguageSwitch
            language={report.language}
            availableLanguages={report.availableLanguages}
          />
        </div>
        <Chip>{new Date(report.timestamp).toLocaleDateString()}</Chip>
      </div>
      <div className='text-center mt-4'>
        <span className='font-bold'>{t('important')}</span> &nbsp;
        {t('saveResults')} &nbsp;
        <Link href={`/compare/?id=${report.id}`} className='underline'>
          {t('compare')}
        </Link>{' '}
        &nbsp;
        {t('toOthers')}
      </div>
      <div className='flex mt-4'>
        <Snippet
          hideSymbol
          color='primary'
          className='w-full justify-center'
          size='lg'
        >
          {report.id}
        </Snippet>
      </div>
      <div className='flex mt-5 justify-end w-full gap-x-1 print:hidden'>
        <ShareBar report={report} />
      </div>
      <div className='flex mt-10'>
        <h1 className={title()}>{t('theBigFive')}</h1>
      </div>
      <BarChart max={120} results={report.results} />
      <DomainTabs
        results={report.results}
        showExpanded={!!showExpanded}
        scoreText={t('score')}
      />
      <PaidBookingCta
        heading='Next step'
        intro='If you want a paid 1:1 leadership interpretation of this 5-domain / 30-facet profile, or a career consultation, book on WhatsApp. Sessions are online worldwide.'
        offers={[
          {
            buttonLabel: 'Book a Big Five Leadership Debrief (from RM1,200)',
            whatsappHref: bigFiveDebriefWhatsApp,
            detailsHref: bigFiveDebriefDetailsUrl('big5-result')
          },
          {
            buttonLabel:
              'Book Career Direction (Student RM650 · Adult RM1,800)',
            whatsappHref: careerDirectionWhatsApp,
            detailsHref: careerDirectDetailsUrl('big5-result')
          }
        ]}
      />
      <p className='text-center mt-6 print:hidden text-default-600'>
        For ongoing 1:1 coaching online worldwide, see{' '}
        <a href={earnedLeadershipUrl} className='underline'>
          Earned Leadership™ 1:1 Coaching
        </a>
        .
      </p>
      <p className='text-center mt-10 print:hidden'>
        {t('typesLead')}{' '}
        <a
          href='https://types.drelijah.org'
          target='_blank'
          rel='noopener'
          className='underline'
        >
          {t('typesLink')}
        </a>
      </p>
      <LeadForm resultId={report.id} locale={locale} />
    </>
  );
};
