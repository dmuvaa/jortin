import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/not-found', '/studio', '/api/'],
    },
    sitemap: 'https://jortin.co.ke/sitemap.xml',
  };
}
