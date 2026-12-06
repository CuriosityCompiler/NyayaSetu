/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.gov.in',
      },
      {
        protocol: 'https',
        hostname: 'nalsa.gov.in',
      },
    ],
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  async rewrites() {
    if (process.env.VERCEL) {
      return [];
    }
    const backendUrl = (
      process.env.BACKEND_INTERNAL_URL || 'http://localhost:4000'
    ).replace(/\/+$/, '');
    return [
      {
        source: '/api/v1/:path((?!chat/query).*)',
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
