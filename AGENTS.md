# AGENTS.md

Guidance for AI coding agents working in this repository. `CLAUDE.md` imports this file, so edit here.

## What this is

Arké Tarot: a bilingual (EN/ES) tarot reading web app. It is a **fully static, client-only** Next.js 15 export hosted on GitHub Pages at <https://pedrogongora.github.io/arke-tarot/>. There is no backend, account or telemetry; all user data lives in the browser's localStorage. The npm package name is still `tarot-reader`.

Stack: Next.js 15 App Router, React 19, TypeScript (strict), Tailwind CSS v4, Zustand 5, next-intl 3, native Canvas 2D, next-pwa.

## Commands

```bash
npm install
npm run dev         # http://localhost:3000/arke-tarot  (the bare / is a 404)
npm run type-check  # tsc --noEmit
npm run lint        # ESLint (Next.js rules); warnings fail too, and block deploys
npm test            # Vitest
npm run build       # static export to out/
npm run check-export  # after build: every page is available offline
npm run design      # serve design prototypes: http://localhost:3001/docs/design/ui-redesign.html
node scripts/generate-icons.mjs   # regenerate icons from public/icon.svg
```

- Before finishing a change, run `type-check`, `lint`, `test`, `build` and `check-export`, then check UI changes in the browser in both locales.
- Tests live in `tests/` and cover pure logic and data only; there are no component tests. `npm test -- watch` starts watch mode.
- `npm start` fails: `next start` does not support `output: 'export'`.
- Do not run `build` while `dev` is running; both write to `.next/`.
- Pushing to `main` deploys to production, after CI runs the same checks. Day-to-day work happens on `develop`.

## Hard constraints

1. **Static export.** No POST route handlers, Server Actions, runtime middleware, cookies/headers or on-demand rendering.
2. **Every dynamic route needs `generateStaticParams`** covering all locales. IDs known only at runtime go in the query string, as in `/log?id=<uuid>`, read with `useSearchParams` inside `<Suspense>`.
3. **Base path is `/arke-tarot`.** `next/link`, `useRouter` and `usePathname` handle it. Raw asset URLs, including `next/image` `src`, do not: prefix them with `process.env.NEXT_PUBLIC_BASE_PATH ?? ''`, or use `cardImageSrc(id)` for card art. `window.location.pathname` includes the base path; do not parse it for locale.
4. **Exported URLs end in a slash** (`trailingSlash: true`). Write links without one; `next/link` and the router add it. `usePathname()` returns it, so normalise before comparing.
5. **Saved readings are a persistent format.** Entries in `tarot-log` embed full card and position objects. Do not rename or remove card IDs, spread IDs, or name/label/description message keys without a migration (see `normalizeLegacyReading` and the store `version`).
6. **Privacy is a product promise.** Do not add analytics or send readings, notes or settings anywhere.

## Layout

| Path | Contents |
|---|---|
| `src/app/[locale]/` | Pages: home, `reading/`, `reading/[spreadId]`, `log/`, `card/`, `card/[cardId]`, `settings/`, `help/`, `about/` |
| `src/app/globals.css` | Colour tokens |
| `src/components/layout/RootDocument.tsx` | `<html>` shell with the no-flash theme script. There is no `src/app/layout.tsx`: `(root)/` and `[locale]/` each have a root layout so `<html lang>` is right |
| `src/components/{layout,canvas,spread,card,reading,log,ui}/` | Components by feature; `ui/` holds shared primitives |
| `src/data/` | Static card, spread and image definitions |
| `src/store/` | Zustand slices; `index.ts` creates the stores and exports hooks |
| `src/lib/` | Prompt building, legacy-reading normalisation, deck and `cn` helpers |
| `src/types/index.ts` | Shared domain types |
| `worker/index.ts` | Extra service worker code, bundled by next-pwa: refreshes card pages saved for offline use |
| `messages/{en,es}.json` | All UI, spread and card text |
| `public/cards/` | Images served by the app (flat). `original-assets/` holds the sources |

## Conventions

- Import through `@/`, not long relative paths. Named exports for components; default exports only where Next.js requires them.
- Pages are Server Components by default: `await params`, call `setRequestLocale(locale)`, then `getTranslations`. Add `'use client'` only for state, effects, stores or browser APIs.
- Interactive dynamic routes use a server `page.tsx` that passes the ID to a colocated `*View.tsx` client component.
- All visible text, including `title` and `aria-label`, goes in **both** message files. Keys must stay identical; `npm test` checks this, TypeScript does not.
- Data files store message keys, not text. Dynamic keys are cast: `t(card.nameKey as Parameters<typeof t>[0])`.
- Internal links include the locale: `` `/${locale}/reading` ``.
- Style with semantic tokens (`bg-surface`, `text-muted`, `border-border`), never raw palette colours, except red/green for danger/success. Merge classes with `cn()` and accept `className` on reusable components.
- Reuse `Button`, `Modal` and `ToggleSwitch` from `components/ui/`.
- Read stores with narrow selectors, or `useShallow` for action groups. In-progress readings are not persisted.
- Icons are inline SVG using `currentColor`; there is no icon library.
- Pan, zoom and drag state live in refs, not React state, because the canvas redraws every frame.

## Common tasks

- **Add a spread:** entry in `src/data/spreads.ts` plus messages in both locales. See [docs/spreads.md](docs/spreads.md).
- **Add a page:** follow the templates in [docs/ui-patterns.md](docs/ui-patterns.md); add it to `OFFLINE_PAGES` in `next.config.ts`, and to `NAV_LINKS` in `Navbar.tsx` if needed. New spreads are picked up automatically.
- **Add a locale or palette:** several files each. Checklists in [docs/i18n.md](docs/i18n.md) and [docs/theming.md](docs/theming.md).
- **Change canvas drawing:** edit `src/components/canvas/drawSpread.ts`. The live canvas and "Copy as PNG" both use it, so check both.
- **Change the AI prompt:** edit `src/lib/ai/buildCopyPrompt.ts` in both languages. See [docs/ai-integration.md](docs/ai-integration.md).

## Further reading

[Architecture](docs/architecture.md) · [Tech stack](docs/tech-stack.md) · [Data models](docs/data-models.md) · [UI patterns](docs/ui-patterns.md) · [Spreads](docs/spreads.md) · [Theming](docs/theming.md) · [i18n](docs/i18n.md) · [AI](docs/ai-integration.md) · [Known issues](docs/known-issues.md)

Check known issues before copying an existing pattern. When a change makes a doc wrong, update the doc in the same change.
