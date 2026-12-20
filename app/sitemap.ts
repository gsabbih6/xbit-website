import type { MetadataRoute } from 'next';
import cities from './data/cities.json';
import industries from './data/industries.json';
import products from './data/products.json';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://xbitinnovations.com';
  const paths = [
    '',
    '/about',
    '/solutions',
    '/locations',
    '/contact',
    '/privacy',
    ...industries.map(({ slug }) => `/solutions/${slug}`),
    ...cities.map(({ slug }) => `/locations/${slug}`),
    ...products.map(({ slug }) => `/products/${slug}`),
  ];

  return paths.map((path) => ({ url: baseUrl + path }));
}
