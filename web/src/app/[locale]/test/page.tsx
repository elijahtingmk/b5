import { use } from 'react';
import { getItems, getInfo } from '@bigfive-org/questions';
import { Survey } from './survey';
import { useTranslations } from 'next-intl';
import { saveTest } from '@/actions';
import { setRequestLocale } from 'next-intl/server';
import { TestLanguageSwitch } from './test-language-switch';
import { pageMeta } from '@/lib/page-meta';
import { title } from '@/components/primitives';

const questionLanguages = getInfo().languages;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  return pageMeta({
    locale,
    path: '/test',
    title: 'Take the Big Five test',
    description:
      '120 questions, about 10 minutes, no registration. A free Big Five personality snapshot from Dr Elijah Ting (Executive Doctorate in Learning & Development).'
  });
}

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ lang?: string }>;
}

export default function TestPage(props: Props) {
  const searchParams = use(props.searchParams);

  const { lang } = searchParams;

  const params = use(props.params);

  const { locale } = params;

  setRequestLocale(locale);
  const language =
    lang || (questionLanguages.some((l) => l.id === locale) ? locale : 'en');
  const questions = getItems(language);
  const t = useTranslations('test');
  return (
    <>
      {locale === 'en' ? (
        <>
          <h1 className={title()}>Take the Big Five test</h1>
          <p className='mt-4 mb-8 text-default-600'>
            Answer 120 short statements about how you usually think, feel and
            act. There are no right or wrong answers, and it takes about 10
            minutes. Your results show the five broad traits and the six facets
            within each.
          </p>
        </>
      ) : null}
      <div className='flex'>
        <TestLanguageSwitch
          availableLanguages={questionLanguages}
          language={language}
        />
      </div>
      <Survey
        questions={questions}
        nextText={t('next')}
        prevText={t('back')}
        resultsText={t('seeResults')}
        saveTest={saveTest}
        language={language}
      />
    </>
  );
}
