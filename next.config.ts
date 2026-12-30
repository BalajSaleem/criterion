import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://criterion.life";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Scripture text exported at build time, read by these routes
  outputFileTracingIncludes: {
    "/questions/**": ["./.scripture/*.json"],
    "/quran/**": ["./.scripture/quran.json"],
    "/hadith/**": ["./.scripture/hadith-*.json"],
    "/api/chat": ["./.scripture/*.json"],
  },
  // Verse and hadith pages that aren't prerendered stream their metadata into
  // <body>, where Google ignores the canonical link, so send it as a header too.
  // Adding Googlebot to `htmlLimitedBots` isn't a fix: with cacheComponents in
  // Next 16.1 it then gets no metadata at all.
  headers: async () =>
    [
      "/quran/:surah(\\d+)/:ayah(\\d+)",
      "/hadith/:collection/:number(\\d+)",
    ].map((source) => ({
      source,
      headers: [
        {
          key: "Link",
          value: `<${siteUrl}${source.replaceAll("(\\d+)", "")}>; rel="canonical"`,
        },
      ],
    })),
  images: {
    remotePatterns: [
      {
        hostname: "avatar.vercel.sh",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
