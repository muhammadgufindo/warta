import type { NextConfig } from 'next';

const isProduction = process.env.NODE_ENV === 'production';

// Next.js needs inline scripts for hydration; everything else is limited to this origin.
const contentSecurityPolicy = [
  "default-src 'self'",
  // Cloudflare injects its Web Analytics beacon at the edge; Turnstile runs from challenges.cloudflare.com.
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com${isProduction ? '' : " 'unsafe-eval'"}`,
  'frame-src https://challenges.cloudflare.com',
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  experimental: {
    // Images are compressed in the browser first; this only bounds the worst case.
    serverActions: { bodySizeLimit: '26mb' },
    proxyClientMaxBodySize: '28mb',
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
