import { basePath, locales } from '@/config/site';

export const DEFAULT_LOCALE = 'en';

/**
 * Pages whose body is English on every locale URL.
 * Locale copies canonicalise to the unprefixed English URL and are not
 * hreflang alternates.
 *
 * - /about, /faq, /privacy: hardcoded English
 * - /riasec and /riasec/result: checklist is English only
 * - /articles: upstream posts by Jonas Enge, English markdown
 * - /types/result: saved 16-type profiles, English
 */
const ENGLISH_ONLY_PREFIXES = [
  '/about',
  '/faq',
  '/privacy',
  '/riasec',
  '/articles',
  '/types'
];

/**
 * Site locales whose IPIP-NEO-120 inventory id matches the locale, so /test
 * shows translated statements. `pt` and `zh` do not: the inventory ids are
 * `pt-br`, `zh-cn` and `zh-hk`, and the test page falls back to English.
 */
export const TEST_INVENTORY_LOCALES = [
  'en',
  'ar',
  'de',
  'es',
  'fr',
  'id',
  'it',
  'no',
  'sv',
  'uk',
  'da',
  'fi',
  'hi',
  'is',
  'ja',
  'pl',
  'ru',
  'th'
];

export function normalizePath(path: string = ''): string {
  if (!path || path === '/') return '';
  return path.startsWith('/') ? path.replace(/\/+$/, '') : `/${path}`;
}

export function isEnglishOnlyPath(path: string = ''): boolean {
  const normalized = normalizePath(path);
  return ENGLISH_ONLY_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/** Locales that have a real translation of this path. English is always included. */
export function translatedLocalesFor(path: string = ''): string[] {
  const normalized = normalizePath(path);
  if (isEnglishOnlyPath(normalized)) return [DEFAULT_LOCALE];
  if (normalized === '/test') {
    return locales.filter((locale) => TEST_INVENTORY_LOCALES.includes(locale));
  }
  return locales;
}

export function isLocaleCopyTranslated(path: string, locale: string): boolean {
  return translatedLocalesFor(path).includes(locale);
}

export function pageUrl(locale: string, path: string = ''): string {
  const normalized = normalizePath(path);
  const prefix = locale === DEFAULT_LOCALE ? '' : `/${locale}`;
  return `${basePath}${prefix}${normalized}`;
}

export function canonicalUrl(locale: string, path: string = ''): string {
  if (!isLocaleCopyTranslated(path, locale)) {
    return pageUrl(DEFAULT_LOCALE, path);
  }
  return pageUrl(locale, path);
}

/** hreflang map. English and x-default are the unprefixed canonical URL. */
export function hreflangLanguages(path: string = ''): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of translatedLocalesFor(path)) {
    languages[locale] = pageUrl(locale, path);
  }
  languages['x-default'] = pageUrl(DEFAULT_LOCALE, path);
  return languages;
}
