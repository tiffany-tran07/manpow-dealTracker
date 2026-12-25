/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // `npm run build` uses .next-build so it never overwrites the running dev folder.
  distDir: process.env.NEXT_DIST_DIR || '.next'
};

export default nextConfig;
