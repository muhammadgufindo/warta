import type { MetadataRoute } from 'next';

// Rendered per request so the public origin comes from the runtime APP_URL.
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.APP_URL ?? 'http://localhost:8080';
  return [
    { url: `${site}/login`, changeFrequency: 'monthly', priority: 1 },
    { url: `${site}/register`, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
