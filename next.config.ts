import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Scripture text exported at build time, read by these routes
  outputFileTracingIncludes: {
    "/questions/**": ["./.scripture/*.json"],
    "/quran/**": ["./.scripture/quran.json"],
    "/hadith/**": ["./.scripture/hadith-*.json"],
    "/sitemap.xml": ["./.scripture/hadith-*.json"],
    "/api/chat": ["./.scripture/*.json"],
  },
  images: {
    remotePatterns: [
      {
        hostname: "avatar.vercel.sh",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
