import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import withPWAInit from '@ducanh2912/next-pwa';
import { SPREAD_DEFINITIONS } from './src/data/spreads';
import { routing } from './src/i18n/routing';

const BASE_PATH = '/arke-tarot';

// Precached so they work offline without a first visit. scripts/check-export.mjs fails if a new
// page is missing here. Individual card pages are left out because of their size (about 25 MB).
const OFFLINE_PAGES = [
  `${BASE_PATH}/`,
  ...routing.locales.flatMap((locale) =>
    [
      '',
      'reading/',
      ...SPREAD_DEFINITIONS.map((spread) => `reading/${spread.id}/`),
      'log/',
      'card/',
      'settings/',
      'help/',
      'about/',
    ].map((path) => `${BASE_PATH}/${locale}/${path}`)
  ),
];

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withPWA = withPWAInit({
  dest: 'public',
  // The start URL is covered by OFFLINE_PAGES
  cacheStartUrl: false,
  dynamicStartUrl: false,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === 'development',
  workboxOptions: {
    disableDevLogs: true,
    // Requests for /en/ must reach the page rule below instead of matching en/index.html in the
    // precache, which would show visitors the previous version after each deployment
    directoryIndex: null,
    manifestTransforms: [
      (entries) => ({
        manifest: [
          ...entries,
          // A null revision is replaced with the build ID by next-pwa
          ...OFFLINE_PAGES.flatMap((page) =>
            ['index.html', 'index.txt'].map((file) => ({ url: `${page}${file}`, revision: null, size: 0 }))
          ),
        ],
        warnings: [],
      }),
    ],
    // Regular expressions are tested against the full URL. Functions are copied into sw.js as
    // text, so they cannot use anything defined outside themselves.
    runtimeCaching: [
      // Main pages: always the latest version, or the precached copy when offline.
      // .txt files are the data Next.js loads when moving between pages.
      {
        urlPattern: ({ url, request, sameOrigin }) =>
          sameOrigin &&
          (request.mode === 'navigate' || url.pathname.endsWith('.txt')) &&
          !/\/card\/[^/]+\//.test(url.pathname),
        handler: 'NetworkOnly',
        options: {
          plugins: [
            {
              handlerDidError: ({ request }) => {
                const path = new URL(request.url).pathname;
                const file = path.endsWith('.txt') ? path : `${path.replace(/\/$/, '')}/index.html`;
                return caches.match(file, { ignoreSearch: true });
              },
            },
          ],
        },
      },
      // Tarot card images — static, cache forever
      {
        urlPattern: /\/cards\/.*\.(jpg|png|webp)$/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'card-images',
          expiration: {
            maxEntries: 100,
            maxAgeSeconds: 365 * 24 * 60 * 60,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // PWA icons — static, cache forever
      {
        urlPattern: /\/icons\/.*\.png$/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'pwa-icons',
          expiration: {
            maxEntries: 20,
            maxAgeSeconds: 365 * 24 * 60 * 60,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
      // Everything else, mainly card pages: available offline once visited
      {
        urlPattern: /^https?:\/\/.*/,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages',
          networkTimeoutSeconds: 10,
          expiration: {
            maxEntries: 400,
            maxAgeSeconds: 30 * 24 * 60 * 60,
          },
          cacheableResponse: { statuses: [0, 200] },
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  output: 'export',
  basePath: BASE_PATH,
  // Exports en/index.html rather than en.html, so both /en and /en/ work on GitHub Pages
  trailingSlash: true,
  // Next.js has no other way to build a 404 page with more than one root layout
  experimental: { globalNotFound: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: BASE_PATH,
  },
  images: {
    unoptimized: true,
  },
};

export default withPWA(withNextIntl(nextConfig));
