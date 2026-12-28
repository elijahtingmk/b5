import type { Metadata } from 'next';
import { basePath, siteConfig } from '@/config/site';
import { canonicalUrl, hreflangLanguages } from '@/lib/indexing';

export const ogImage = {
  url: `${basePath}/og-image.png`,
  alt: 'Big Five Snapshot by Dr Elijah Ting (Executive Doctorate in Learning & Development) · drelijah.org'
};

export function metaDescription(description: string): string {
  const clean = description.replace(/\s+/g, ' ').trim();
  if (clean.length <= 155) return clean;
  const cut = clean.slice(0, 154);
  const space = cut.lastIndexOf(' ');
  const base = (space > 80 ? cut.slice(0, space) : cut).replace(/[.,;:]+$/, '');
  return `${base}…`;
}

export function pageMeta({
  locale,
  path = '',
  title,
  description,
  noindex = false
}: {
  locale: string;
  path?: string;
  title: string;
  description: string;
  noindex?: boolean;
}): Metadata {
  const branded = `${title} · drelijah.org`;
  const url = canonicalUrl(locale, path);
  const summary = metaDescription(description);
  const metadata: Metadata = {
    title: { absolute: branded },
    description: summary,
    alternates: {
      canonical: url,
      // noindex pages stay out of the hreflang set. Indexable pages list
      // only locales that actually translate this path; English is unprefixed.
      ...(noindex ? {} : { languages: hreflangLanguages(path) })
    },
    openGraph: {
      type: 'website',
      url,
      title: branded,
      description: summary,
      images: ogImage
    },
    twitter: {
      card: 'summary_large_image',
      title: branded,
      description: summary,
      site: basePath,
      creator: siteConfig.creator,
      images: ogImage
    }
  };
  if (noindex) metadata.robots = { index: false, follow: true };
  return metadata;
}
