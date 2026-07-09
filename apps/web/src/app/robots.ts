import type { MetadataRoute } from 'next';

const SITE_URL = process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // The authed product is not worth a crawl budget, and /api leaks nothing useful.
      disallow: ['/api/', '/app/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
