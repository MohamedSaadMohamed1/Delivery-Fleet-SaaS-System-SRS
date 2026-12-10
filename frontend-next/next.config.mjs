import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: __dirname,
  reactStrictMode: false,
  async rewrites() {
    const nestBackendUrl = process.env.NEST_API_URL || 'http://localhost:4044';
    return [
      {
        source: '/api/:path*',
        destination: `${nestBackendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
