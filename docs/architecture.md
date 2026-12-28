# Architecture

## Overview

Arké Tarot is a client-only web app built with the Next.js 15 App Router and exported as static files (`output: 'export'`). Server Components run only at build time. Everything interactive runs in the browser, and user data is kept in localStorage.

```
messages/*.json ─┐
src/data/*.ts ───┼─ next build ─→ out/ ─→ GitHub Pages ─→ browser
src/app/** ──────┘                                          ├─ Zustand ↔ localStorage
                                                            ├─ Canvas 2D spread
                                                            └─ service worker cache
```

## Directory Map

```
src/
├── app/
│   ├── (root)/                 / page: redirects to /en or /es: the chosen language, or the browser's. Has its own root layout
│   ├── global-not-found.tsx    404 page in both languages
│   ├── manifest.ts             PWA manifest
│   ├── globals.css             Theme tokens and base styles
│   └── [locale]/
│       ├── layout.tsx          Root layout per locale: RootDocument, NextIntlClientProvider, AppShell
│       ├── page.tsx            Home
│       ├── reading/            Spread selector
│       │   └── [spreadId]/     Active reading (page.tsx + SpreadReadingView.tsx)
│       ├── log/                Reading list, and detail through ?id= (LogDetailView.tsx)
│       ├── card/               Card library
│       │   └── [cardId]/       Card reference
│       ├── settings/           Language, theme, palette, reversals
│       ├── help/               Usage and install guide
│       └── about/              About, licences
├── components/
│   ├── layout/                 RootDocument, AppShell, Navbar, ThemeSync, ThemeToggle, ArkeLogo
│   ├── canvas/                 SpreadCanvas, drawing, image cache, renderer, viewport and interaction hooks, geometry
│   ├── spread/                 SpreadSelector, SpreadPreview, SpreadStage (reading layout), HeaderPill, CardPanel
│   ├── card/                   CardImage, CardDetail
│   ├── reading/                ReadingPanel, ReadingNotes, ReadingActions, CopyPromptModal
│   ├── log/                    ReadingCard, ReadingDetail
│   └── ui/                     Button, Modal, BottomSheet, ToggleSwitch, LocaleSwitcher, ChevronIcon
├── data/                       cards.ts, spreads.ts, cardImages.ts
├── i18n/                       next-intl routing and message loading
├── lib/
│   ├── ai/                     Copy-prompt builder
│   ├── storage/                Legacy-reading normalisation
│   ├── hooks/                  useSwitchLocale, useResolvedTheme, useMediaQuery, useWindowHeight
│   ├── metadata.ts             Metadata shared by the root layouts
│   ├── theme.ts                Theme resolution and the no-flash script
│   └── utils/                  cn(), shuffle/draw helpers, sheet snapping
├── store/                      Slices and store hooks
└── types/                      Shared types
```

## Rendering Model

| Route | Component type | Notes |
|---|---|---|
| Home, help, about, card library, card detail | Server | Fully static content |
| `/[locale]/reading` | Server page, client `SpreadSelector` | Mounting the selector clears the active reading |
| `/[locale]/reading/[spreadId]` | Server page, client `SpreadReadingView` | One page per locale and spread |
| `/[locale]/log` | Client | Reading IDs exist only in the browser, so detail uses `?id=` |
| `/[locale]/settings` | Client | |

## State

`src/store/index.ts` creates three separate stores from slice factories:

| Store | localStorage key | Contents |
|---|---|---|
| `useSettingsStore` | `tarot-settings` (version 2) | `UserSettings` |
| `useLogStore` | `tarot-log` (version 1) | Saved readings, newest first |
| `useReadingStore` | not persisted | Active reading, spread, `isDirty` |

`isDirty` controls the Save button. Edits set it to true and `markSaved()` clears it. Saving again updates the existing log entry with the same ID.

`SpreadReadingView` derives progress from the stored `drawnCards`. Do not track it in local state: the view remounts when the language changes, while the reading survives.

## Reading Flow

```
/reading → SpreadSelector clears the active reading
  → /reading/[spreadId] → initReading(spread)
  → Draw / Draw All
      fixed spread:  drawForSpread() draws for the positions still empty; Draw Card uses the first, Draw All uses them all
      free reading:  drawSingleCard() picks an undrawn card and a random position; the user labels and drags it
  → addDrawnCard() → canvas and ReadingPanel update
  → Save → addReading() or updateReading() → localStorage
  → AI Prompt → CopyPromptModal → buildCopyPrompt() → clipboard
```

## Canvas

Spreads are laid out in a fixed 1200×900 world (`WORLD`), whatever the screen shape. Positions and the saved `canvasX`/`canvasY` are fractions of it, and can fall outside 0–1 when a card is dragged out. The viewport maps the world to the screen.

`SpreadCanvas` owns the `<canvas>` and shares mutable refs with these modules:

- `useCanvasRenderer` runs a continuous `requestAnimationFrame` loop, handling device pixel ratio, the viewport and deal animation timing.
- `useCanvasInteraction` is one Pointer Events state machine for mouse and touch: tap, pan, pinch, card drag, hold and pile fan-out. Movement under 8 px counts as a tap.
- `useViewport` owns pan and zoom, with animation and momentum. `viewport.ts` has the pure maths. Zoom limits are relative to the zoom that fits the spread.
- `drawSpread.ts` draws placeholders, cards and labels. It is synchronous and the only drawing code.
- `cardImageCache.ts` loads card images and shares them between canvases. Cards still loading are skipped until a later frame.
- `cardGeometry.ts` has pure functions for card size, position, bounds, fan layout and rotated hit-testing.

Viewport, drag, fan and peek state are refs, so changing them never re-renders React; the loop picks them up on the next frame. "Copy as PNG" (`renderSpreadSnapshot`) loads every image first, then calls the same `drawSpread` at 4 px per world unit, cropped to the spread, without viewport, selection or animation.

## PWA

`@ducanh2912/next-pwa` generates `public/sw.js` during production builds only (git-ignored). On first visit it downloads compiled assets, card images, icons and the main pages in both languages.

- **Main pages** (`OFFLINE_PAGES` in `next.config.ts`): always fetched from the network, falling back to the precached copy when offline. `npm run check-export` fails if a page is missing from the list.
- **Individual card pages:** left out because of their size. They work offline for 30 days after a visit. When a new version installs, `worker/index.ts` downloads the visited ones again, because their old CSS and JavaScript are deleted. If that download fails, the page has no styling offline until it is next visited online.

## Deployment

A push to `main` runs [deploy.yml](../.github/workflows/deploy.yml): `npm ci`, lint, tests, `npm run build`, type-check, `check-export`, then publish `out/`. Any failure stops the deployment. The base path `/arke-tarot` is set in `next.config.ts` and also written out in `src/app/manifest.ts`. `trailingSlash: true` exports `en/index.html`, so `/en/` is served directly and GitHub Pages redirects `/en` to it. `src/app/global-not-found.tsx` is exported as `404.html`.
