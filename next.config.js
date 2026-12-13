const createNextIntlPlugin = require("next-intl/plugin");

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  images: {
    // Logos/photos/covers are free-text URLs (Supabase Storage uploads,
    // admin-pasted news covers, scraped vacancy source images) — there's no
    // fixed set of hosts to allowlist, so accept any HTTPS host.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async redirects() {
    // Ukrainian moved from /uk to /ua — keep old (indexed) links working.
    return [
      { source: "/uk", destination: "/ua", permanent: true },
      { source: "/uk/:path*", destination: "/ua/:path*", permanent: true },
      // The English course moved from /english-course (14 December 2026).
      { source: "/english-course", destination: "/english-courses-for-seafarers", permanent: true },
      { source: "/english-course/:slug", destination: "/english-courses-for-seafarers/:slug", permanent: true },
      { source: "/:lang(ru|ua|pl|ro)/english-course", destination: "/:lang/english-courses-for-seafarers", permanent: true },
      { source: "/:lang(ru|ua|pl|ro)/english-course/:slug", destination: "/:lang/english-courses-for-seafarers/:slug", permanent: true },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
