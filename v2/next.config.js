/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // cPanel Node.js App runs this as a long-lived process
  images: {
    unoptimized: true, // standalone host has no sharp; product art is already small SVG/WebP
    remotePatterns: [{ protocol: "https", hostname: "picsum.photos" }, { protocol: "https", hostname: "placehold.co" }],
  },
};

module.exports = nextConfig;
