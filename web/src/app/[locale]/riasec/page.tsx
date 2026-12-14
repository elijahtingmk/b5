import { setRequestLocale } from 'next-intl/server';
import { title } from '@/components/primitives';
import { OnetAttribution } from '@/components/onet-attribution';
import { Checklist } from './checklist';
import { pageMeta } from '@/lib/page-meta';

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  return pageMeta({
    locale,
    path: '/riasec',
    title: 'Career Interest Checklist (RIASEC)',
    description:
      'Free 60-activity career interest checklist based on the O*NET® Interest Profiler Short Form. See your Holland Code (RIASEC) interest areas.'
  });
}

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function RiasecPage(props: Props) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  return (
    <section lang='en'>
      <h1 className={title()}>Career Interest Checklist</h1>
      <p className='mt-4 text-default-600'>
        O*NET® Interest Profiler Short Form · Holland Code (RIASEC) · 60
        activities · English only
      </p>
      <p className='mt-4 text-default-600'>
        The Holland Code (RIASEC: Realistic, Investigative, Artistic, Social,
        Enterprising, Conventional) is a career-interest checklist. It helps
        people see which kinds of work environments suit them.
      </p>
      <Checklist />
      <OnetAttribution />
    </section>
  );
}
