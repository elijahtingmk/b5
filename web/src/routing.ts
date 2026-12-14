import { defineRouting } from 'next-intl/routing';
import { locales } from './config/site';

export const defaultLocale = 'en';

// English is the default locale and is served without a prefix.
// Other locales keep /<locale>.
export const localePrefix = 'as-needed' as const;

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix,
  // Page metadata sets hreflang. The middleware Link header would list every
  // locale, including /en and pages that are still English text.
  alternateLinks: false
});
