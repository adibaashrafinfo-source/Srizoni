/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig = {
  output: "standalone", // cPanel Node.js App runs this as a long-lived process
  poweredByHeader: false,
  // The site does not use next/image, so the image optimizer (/_next/image) is switched off and no
  // remote host is allowed: it would otherwise fetch and re-encode any URL a stranger gives it.
  images: { unoptimized: true, remotePatterns: [] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

module.exports = nextConfig;
