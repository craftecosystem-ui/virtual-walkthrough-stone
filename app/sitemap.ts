import type { MetadataRoute } from 'next'

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/gallery`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/bazaar`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE}/guide`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/credits`, changeFrequency: 'monthly', priority: 0.4 },
  ]
}
