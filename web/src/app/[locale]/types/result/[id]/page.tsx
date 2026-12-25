import { notFound } from 'next/navigation';
import { Chip } from '@nextui-org/react';
import { Snippet } from '@nextui-org/snippet';
import { getTypeResult } from '@/actions/type-result';
import { heading, title } from '@/components/primitives';
import { TYPES_SITE_ORIGIN } from '@/config/enquiry';
import { pageMeta } from '@/lib/page-meta';
import { typeDetailParts } from '@/lib/type-share';
import { PaidBookingCta } from '@/components/paid-booking-cta';
import {
  bigFiveDebriefDetailsUrl,
  bigFiveDebriefWhatsApp,
  careerDirectDetailsUrl,
  careerDirectionWhatsApp,
  earnedLeadershipUrl
} from '@/config/booking';

export async function generateMetadata(props: {
  params: Promise<{ id: string; locale: string }>;
}) {
  const { locale, id } = await props.params;
  return pageMeta({
    locale,
    path: `/types/result/${id}`,
    title: 'Your 16-type personality profile',
    description: 'A saved 16-type personality profile from types.drelijah.org.',
    noindex: true
  });
}

interface Props {
  params: Promise<{ id: string; locale: string }>;
}

// One saved result from types.drelijah.org, opened from the result number.
// The link goes out in the enquiry email when the person chose to share it.
export default async function TypeResultPage(props: Props) {
  const { id } = await props.params;
  const report = await getTypeResult(id.substring(0, 24));
  if (!report) notFound();

  const parts = typeDetailParts(report.typeDetail);

  return (
    <section lang='en-GB'>
      <div className='flex justify-end'>
        <Chip>{new Date(report.timestamp).toLocaleDateString('en-GB')}</Chip>
      </div>

      <h1 className={title({ class: 'mt-6 block' })}>
        16-type personality profile
      </h1>
      <p className='mt-6 text-5xl font-semibold tracking-widest'>
        {report.typeCode}
      </p>

      {parts.length > 0 && (
        <>
          <h2 className={heading({ class: 'mt-10' })}>The four letter-pairs</h2>
          <ul className='mt-4 flex flex-col gap-2'>
            {parts.map((part) => (
              <li
                key={part}
                className='rounded-large border border-default-200 p-3'
              >
                {part}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className={heading({ class: 'mt-10' })}>Result number</h2>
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

      <p className='mt-10 text-default-600'>
        This profile was taken on{' '}
        <a href={TYPES_SITE_ORIGIN} className='underline'>
          types.drelijah.org
        </a>
        .{' '}
        <a href={`${TYPES_SITE_ORIGIN}/about.html`} className='underline'>
          Read how it is scored
        </a>
        .
      </p>

      <PaidBookingCta
        heading='Next step'
        intro='If you want a paid 1:1 leadership interpretation of a Big Five profile, or a career consultation, book on WhatsApp. Sessions are online worldwide.'
        offers={[
          {
            buttonLabel: 'Book a Big Five Leadership Debrief (from RM1,200)',
            whatsappHref: bigFiveDebriefWhatsApp,
            detailsHref: bigFiveDebriefDetailsUrl('big5-types-result')
          },
          {
            buttonLabel:
              'Book Career Direction (Student RM650 · Adult RM1,800)',
            whatsappHref: careerDirectionWhatsApp,
            detailsHref: careerDirectDetailsUrl('big5-types-result')
          }
        ]}
      />
      <p className='text-center mt-6 text-default-600'>
        For ongoing 1:1 coaching online worldwide, see{' '}
        <a href={earnedLeadershipUrl} className='underline'>
          Earned Leadership™ 1:1 Coaching
        </a>
        .
      </p>
    </section>
  );
}
