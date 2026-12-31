/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const PRIVATE = ["/admin/:path*", "/slip/:path*", "/seller/:path*", "/account/:path*", "/cart", "/checkout", "/order-success", "/wishlist", "/signin", "/register", "/forgot-password", "/reset-password", "/delete-account"];

const nextConfig = {
  poweredByHeader: false,
  // Inlined at build time: SRIZONI_FORCE_DEMO=1 builds a mock-data site that never touches a database (see src/lib/demo/mode.ts).
  env: { SRIZONI_FORCE_DEMO: process.env.SRIZONI_FORCE_DEMO === "1" ? "1" : "" },
  async headers() {
    // Without this, files in public/ are sent with max-age=0 and re-checked on every visit. Names are not
    // content-hashed, so a week (not forever): give a changed picture a new name.
    const week = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      // Private and one-person pages stay out of search results; so does the whole Vercel design preview (a copy of srizoni.com).
      ...[...PRIVATE, ...(process.env.VERCEL ? ["/:path*"] : [])].map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex" }] })),
      ...["/images/:path*", "/fonts/:path*", "/logo.webp"].map((source) => ({ source, headers: week })),
    ];
  },
  output: "standalone", // cPanel Node.js App runs this as a long-lived process
  images: {
    unoptimized: true, // standalone host has no sharp; product art is already small SVG/WebP
    remotePatterns: [{ protocol: "https", hostname: "picsum.photos" }, { protocol: "https", hostname: "placehold.co" }],
  },
};

module.exports = nextConfig;
