import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PREMYO — prévention, récupération, mobilité',
    short_name: 'PREMYO',
    description: 'Ta séance quotidienne de prévention, récupération et mobilité, construite autour de tes entraînements et de ton match.',
    lang: 'fr',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#070b14',
    theme_color: '#070b14',
    categories: ['health', 'fitness', 'sports'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
