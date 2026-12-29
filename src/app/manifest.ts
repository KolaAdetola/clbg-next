import type { MetadataRoute } from 'next'

// What a phone reads when someone adds the site to their home screen. Icons: scripts/make-icons.mjs
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Collective Labs Opportunities',
    short_name: 'Collective Labs',
    description: 'Competitions, grants and programmes for student startups at Nile University, curated by Collective Labs.',
    id: '/', scope: '/', start_url: '/account', display: 'standalone', lang: 'en',
    background_color: '#FFFFFF', theme_color: '#FFFFFF',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
