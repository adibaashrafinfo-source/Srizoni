/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig = {
  poweredByHeader: false,
  // Inlined at build time: SRIZONI_FORCE_DEMO=1 builds a mock-data site that never touches a database (see src/lib/demo/mode.ts).
  env: { SRIZONI_FORCE_DEMO: process.env.SRIZONI_FORCE_DEMO === "1" ? "1" : "" },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  output: "standalone", // cPanel Node.js App runs this as a long-lived process
  images: {
    unoptimized: true, // standalone host has no sharp; product art is already small SVG/WebP
    remotePatterns: [{ protocol: "https", hostname: "picsum.photos" }, { protocol: "https", hostname: "placehold.co" }],
  },
};

module.exports = nextConfig;
