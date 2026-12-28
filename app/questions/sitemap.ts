import type { MetadataRoute } from "next";
import { QUESTIONS } from "@/lib/questions";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://criterion.life";

export default function sitemap(): MetadataRoute.Sitemap {
  return QUESTIONS.map(({ slug }) => ({
    url: `${siteUrl}/questions/${slug}`,
    priority: 0.9,
  }));
}
