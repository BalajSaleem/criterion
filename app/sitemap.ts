import type { MetadataRoute } from "next";
import { getCollectionMetadata } from "@/lib/hadith-metadata";
import { QUESTIONS } from "@/lib/questions";
import { FAMOUS_VERSES } from "@/lib/quran-famous-verses";
import { SURAH_METADATA } from "@/lib/quran-metadata";
import { getAllTopicsSorted } from "@/lib/topics";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://criterion.life";

const STATIC_PAGES = [
  { path: "", priority: 1.0 },
  { path: "/topics", priority: 0.9 },
  { path: "/quran", priority: 0.9 },
  { path: "/quran/search", priority: 0.9 },
  { path: "/hadith/search", priority: 0.9 },
  { path: "/hadith", priority: 0.8 },
  { path: "/about", priority: 0.8 },
  { path: "/how-it-works", priority: 0.8 },
  { path: "/faq", priority: 0.8 },
  { path: "/api", priority: 0.8 },
  { path: "/developers", priority: 0.7 },
  { path: "/privacy", priority: 0.7 },
];

/**
 * Lists only the strongest pages so search engines reach them first, rather
 * than all ~40,000 verses and hadiths. The rest stay public and indexable
 * through previous/next links.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const nawawiCount = getCollectionMetadata("nawawi40")?.totalHadiths ?? 0;

  return [
    ...STATIC_PAGES,
    ...QUESTIONS.map(({ slug }) => ({
      path: `/questions/${slug}`,
      priority: 0.9,
    })),
    ...getAllTopicsSorted().map(({ slug, priority }) => ({
      path: `/topics/${slug}`,
      priority,
    })),
    ...SURAH_METADATA.map(({ number }) => ({
      path: `/quran/${number}`,
      priority: 0.7,
    })),
    ...FAMOUS_VERSES.map(({ surah, ayah }) => ({
      path: `/quran/${surah}/${ayah}`,
      priority: 0.6,
    })),
    ...Array.from({ length: nawawiCount }, (_, i) => ({
      path: `/hadith/nawawi40/${i + 1}`,
      priority: 0.6,
    })),
  ].map(({ path, priority }) => ({ url: `${siteUrl}${path}`, priority }));
}
