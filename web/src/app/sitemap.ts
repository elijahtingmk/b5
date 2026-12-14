import { MetadataRoute } from 'next';
import { hreflangLanguages, pageUrl } from '@/lib/indexing';

// Fixed content dates, not the build clock. Home, test, RIASEC and about
// changed with the public copy on 2026-12-14. FAQ and privacy keep the date
// of their last content commit.
const LAST_MODIFIED: Record<string, string> = {
  '': '2026-12-14',
  '/test': '2026-12-14',
  '/riasec': '2026-12-14',
  '/about': '2026-12-14',
  '/faq': '2026-12-07',
  '/privacy': '2026-12-07'
};

// Articles stay reachable but are noindex, so they are not listed.
// /compare is translated and carries hreflang in its own metadata; it was
// not in the previous sitemap.
const PATHS = ['', '/test', '/riasec', '/about', '/faq', '/privacy'];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({
    url: pageUrl('en', path),
    lastModified: LAST_MODIFIED[path],
    alternates: {
      languages: hreflangLanguages(path)
    }
  }));
}
