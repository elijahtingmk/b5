import { use } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@nextui-org/link';
import { button as buttonStyles } from '@nextui-org/theme';
import { title, subtitle } from '@/components/primitives';
import clsx from 'clsx';
import { FeaturesGrid } from '@/components/features-grid';
import {
  ExperimentIcon,
  LanguageIcon,
  LogosOpensource,
  MoneyIcon,
  PlusLinearIcon
} from '@/components/icons';
import { ArrowRightIcon } from '@/components/icons';
import { compareDesc } from 'date-fns';
import { allPosts } from 'contentlayer/generated';
import { PostCard } from '@/components/post-card';
import { SonarPulse } from '@/components/sonar-pulse';
import { Button } from '@nextui-org/button';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/page-meta';
import { Chip, Tooltip } from '@nextui-org/react';
import NextLink from 'next/link';
import { Link as LocaleLink } from '@/navigation';
import { Translated } from '@/components/translated';
import { bigFiveDebriefUrl, earnedLeadershipUrl } from '@/config/booking';

interface Props {
  params: Promise<{ locale: string }>;
}

const HOME_DESCRIPTION =
  'Take a free Big Five personality test from Dr Elijah Ting, ED – L&D. Learn your traits and compare with people you know.';

const HOME_INTRO =
  'This free Big Five personality test uses 120 public-domain statements from the IPIP-NEO-120 inventory and takes about 10 minutes. You receive a snapshot of five broad traits (Openness, Conscientiousness, Extraversion, Agreeableness and Neuroticism) and the six facets within each. It is offered by Dr Elijah Ting (Executive Doctorate in L&D), who uses personality and career tools in 1:1 leadership and career coaching online worldwide.';

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'frontpage' });
  const translated = t('seo.description');
  return pageMeta({
    locale,
    title: t('seo.title'),
    description: translated.length <= 155 ? translated : HOME_DESCRIPTION
  });
}

export default function Home(props: Props) {
  const params = use(props.params);

  const { locale } = params;

  setRequestLocale(locale);
  const t = useTranslations('frontpage');
  const f = useTranslations('facets');

  const posts = allPosts
    .sort((a, b) => compareDesc(new Date(a.date), new Date(b.date)))
    .slice(0, 3);

  const features = [
    {
      title: t('cards.open.title'),
      description: t('cards.open.text'),
      icon: LogosOpensource({})
    },
    {
      title: t('cards.free.title'),
      description: t('cards.free.text'),
      icon: MoneyIcon({})
    },
    {
      title: t('cards.scientific.title'),
      description: t('cards.scientific.text'),
      icon: ExperimentIcon({})
    },
    {
      title: t('cards.translated.title'),
      description: t.raw('cards.translated.text'),
      icon: LanguageIcon({})
    }
  ];

  const titleDescription = t.rich('description.top', {
    violet: (chunks) => (
      <span className={title({ color: 'violet' })}>{chunks}</span>
    )
  });

  return (
    <section className='relative'>
      <div>
        <section className='flex flex-col items-center justify-center gap-4 py-8 md:py-10'>
          <div className='flex relative z-20 flex-col gap-6 w-full lg:w-1/2 xl:mt-10'>
            <div className='text-center justify-center mt-10'>
              <h1 className={title()}>{titleDescription}</h1>
              <br />
              <h2 className={subtitle({ class: 'mt-4' })}>
                {t('description.info')}
              </h2>
              {locale === 'en' ? (
                <p className='mt-6 text-base md:text-lg text-default-700'>
                  {HOME_INTRO}
                </p>
              ) : null}
            </div>

            <div className='flex flex-col md:flex-row items-center gap-4 justify-center'>
              <Link
                href='/test'
                className={clsx(
                  buttonStyles({
                    color: 'primary',
                    radius: 'full',
                    variant: 'shadow',
                    size: 'lg',
                    fullWidth: true
                  }),
                  'md:w-auto'
                )}
              >
                {t('call_to_action')} <ArrowRightIcon />
              </Link>
              <Link
                isExternal
                className={clsx(
                  buttonStyles({
                    variant: 'bordered',
                    radius: 'full',
                    size: 'lg',
                    fullWidth: true
                  }),
                  'md:w-auto'
                )}
                href={earnedLeadershipUrl}
              >
                Coaching with Dr Elijah Ting, ED – L&D
              </Link>
            </div>
            <p className='text-center text-default-600'>
              <a href={earnedLeadershipUrl} className='underline'>
                Earned Leadership™ 1:1 Coaching
              </a>
              {' · '}
              <a href={bigFiveDebriefUrl} className='underline'>
                Big Five Leadership Debrief
              </a>
            </p>
            <p className='text-center text-default-600'>
              Choosing a career direction? Try the{' '}
              <LocaleLink href='/riasec' className='underline'>
                Career Interest Checklist (RIASEC)
              </LocaleLink>
              .{' '}
              <a href='https://types.drelijah.org' className='underline'>
                Also try the free 16-type personality test
              </a>
              .
            </p>
          </div>

          <div className='font-normal text-default-500 block max-w-full text-center underline'>
            {t('no_registration')}
          </div>
        </section>

        <div className='mt-20 mx-2'>
          <FeaturesGrid features={features} />
        </div>
      </div>

      <div className='mt-20 lg:mt-44 text-center'>
        <h2 className={title()}>{t('compare.title')}</h2>

        <div className='mt-10'>
          <div className='text-lg lg:text-xl font-normal text-default-500'>
            {t('compare.text1')} {t('compare.text2')}
          </div>
        </div>
      </div>

      <div className='text-center h-64 md:h-80 mt-44 md:mt-56'>
        <SonarPulse
          color='#7928CA'
          icon={
            <Tooltip
              showArrow
              color='secondary'
              content={t('call_to_action')}
              offset={10}
              radius='full'
            >
              <Button
                isIconOnly
                aria-label={t('call_to_action')}
                className='z-50 w-auto h-auto bg-gradient-to-b from-[#FF1CF7] to-[#7928CA]'
                radius='full'
                as={Link}
                href='/test'
              >
                <PlusLinearIcon
                  className='flex items-center justify-center rounded-full text-white'
                  size={54}
                />
              </Button>
            </Tooltip>
          }
        >
          <div
            className='absolute rounded-full'
            style={{
              width: '130px',
              top: 130 / 6,
              left: -120
            }}
          >
            {buildCircle([
              {
                name: f('openness_to_experience.title'),
                href: '/articles/openness_to_experience'
              },
              {
                name: f('conscientiousness.title'),
                href: '/articles/conscientiousness'
              },
              { name: f('extraversion.title'), href: '/articles/extraversion' },
              {
                name: t('compare.action'),
                href: '/compare'
              },
              {
                name: f('agreeableness.title'),
                href: '/articles/agreeableness'
              },
              { name: f('neuroticism.title'), href: '/articles/neuroticism' }
            ]).map((e, idx) => (
              <div key={idx}>
                <Button
                  key={idx}
                  name={e.name}
                  style={e.style}
                  className='absolute hidden md:inline-flex hover:bg-secondary'
                  variant='bordered'
                  as={Link}
                  href={e.href}
                  aria-label={e.name}
                >
                  {e.name}
                </Button>
                <Chip
                  size='sm'
                  color='secondary'
                  variant='shadow'
                  aria-label={e.name}
                  classNames={{
                    base: 'absolute md:hidden rounded-full left-[85px]',
                    content: 'drop-shadow shadow-black text-white w-full w-36'
                  }}
                  style={e.smallStyle}
                  as={Link}
                  href={e.href}
                >
                  {e.name}
                </Chip>
              </div>
            ))}
          </div>
        </SonarPulse>
      </div>

      <div className='text-center mx-2'>
        <Link href='/articles' color='foreground'>
          <h2 className={title()}>Latest posts</h2>
        </Link>
        <h2 className={subtitle({ class: 'mt-4' })}>
          All the latest and greatest news and articles on #personality
        </h2>
        <div className='mt-10 grid gap-4 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]'>
          {posts.map((post, idx) => (
            <PostCard key={idx} {...post} />
          ))}
        </div>
        <div className='mt-10'>
          <Link
            isBlock
            as={NextLink}
            className='mb-8 -ml-3 text-default-500 hover:text-default-900 text-lg'
            color='foreground'
            href='/articles'
            size='md'
          >
            Show all articles ...
          </Link>
        </div>
      </div>

      <Translated />
    </section>
  );
}
const buildCircle = (list: { name: string; href: string }[]) => {
  const num = list.length; // Number of Avatars
  const radius = 180; // Distance from center
  const start = -90; // Shift start from 0
  const slice = 360 / num;

  return list.map((item, idx) => {
    const rotate = slice * idx + start;
    return {
      name: item.name,
      href: item.href,
      style: {
        transform: `rotate(${rotate}deg) translate(${radius - 20}px) rotate(${-rotate}deg)`,
        width: '195px'
      },
      smallStyle: {
        transform: `rotate(${rotate}deg) translate(${radius - 60}px) rotate(${-rotate}deg)`
      }
    };
  });
};
