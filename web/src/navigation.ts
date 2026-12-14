import { createNavigation } from 'next-intl/navigation';
import { localePrefix, routing } from './routing';

export { localePrefix };

// createNavigation knows the default locale, so English links render as
// unprefixed canonical URLs during SSR. The older shared-pathnames helper
// prefixed /en on the server and only dropped it after hydration.
export const { Link, redirect, usePathname, useRouter } =
  createNavigation(routing);
