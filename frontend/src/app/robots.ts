import type { MetadataRoute } from 'next';

// Rendered per request so the public origin comes from the runtime APP_URL.
export const dynamic = 'force-dynamic';

// Only the public entry pages are meant for search engines; everything else needs a session.
export default function robots(): MetadataRoute.Robots {
  const site = process.env.APP_URL ?? 'http://localhost:8080';
  return {
    rules: { userAgent: '*', allow: ['/login', '/register'], disallow: ['/dashboard', '/posts', '/users', '/admin', '/logs', '/verify-email', '/reset-password', '/api/'] },
    sitemap: `${site}/sitemap.xml`,
  };
}
