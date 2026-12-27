# Tech Stack

## Framework: Next.js 15 (App Router, static export)

`output: 'export'` produces plain files for GitHub Pages. Server Components run at build time, so static pages ship translated HTML. Features that need a server are unavailable: Server Actions, POST route handlers, middleware and image optimisation (`images.unoptimized` is set).

## Language: TypeScript 5

Strict mode. Shared types live in `src/types/index.ts`; `@/*` maps to `src/*`.

## Styling: Tailwind CSS v4 + CSS Custom Properties

Configured in CSS through `@import "tailwindcss"` and `@theme inline` in `globals.css`; there is no `tailwind.config.js`. See [theming.md](theming.md).

## State: Zustand 5

Three stores for settings, log and active reading. The first two use the `persist` middleware. See [architecture.md](architecture.md#state).

## i18n: next-intl 3

The locale is the first URL segment. See [i18n.md](i18n.md).

## Canvas: Native Canvas 2D

No canvas library; two hooks own drawing and input. See [architecture.md](architecture.md#canvas).

## PWA: @ducanh2912/next-pwa

Generates a Workbox service worker on production builds and is disabled in development.

## Packages

Versions are the ranges in `package.json`.

| Package | Version | Purpose |
|---|---|---|
| `next` | ^15.3.3 | Framework |
| `react`, `react-dom` | ^19.0.0 | UI |
| `next-intl` | ^3.26.3 | Translations and locale routing config |
| `zustand` | ^5.0.3 | State management |
| `clsx`, `tailwind-merge` | ^2.1.1, ^2.6.0 | Combined in `cn()` |
| `uuid` | ^11.0.5 | Reading IDs |
| `@anthropic-ai/sdk` | ^0.105.0 | Imported only by unused provider code |
| `tailwindcss`, `@tailwindcss/postcss` | ^4.0.0 | Styling (dev) |
| `@ducanh2912/next-pwa` | ^10.2.9 | Service worker generation (dev) |
| `sharp` | ^0.35.2 | `scripts/generate-icons.mjs` (dev) |
| `typescript` | ^5.7.3 | Type checking (dev) |

Unit tests in `tests/` run with Vitest, through `scripts/test.mjs`. ESLint uses the Next.js rules (`eslint.config.mjs`). There is no formatter. CI uses Node 22.
