import type { Metadata } from 'next';

// Next.js does not add the base path to metadata icon URLs
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Shared by every root layout. */
export const rootMetadata: Metadata = {
  title: 'Arké Tarot',
  description: 'Draw cards. Listen to what arises.',
  applicationName: 'Arké Tarot',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Arké',
  },
  formatDetection: { telephone: false },
  icons: {
    apple: `${basePath}/apple-touch-icon.png`,
    icon: [
      { url: `${basePath}/icon.svg`, type: 'image/svg+xml' },
      { url: `${basePath}/favicon.png`, sizes: '32x32', type: 'image/png' },
    ],
  },
};
