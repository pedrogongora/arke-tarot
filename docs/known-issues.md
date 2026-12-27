# Known Issues

Found in the code review of 2026-12-27. Remove entries as they are fixed.

## Bugs

1. **Changing language in Settings leads to a 404.** `switchLocale` in `src/app/[locale]/settings/page.tsx` replaces segment 1 of `window.location.pathname`, which is the base path rather than the locale, giving `/arke-tarot/es/en/settings`. `LocaleSwitcher` does this correctly with `usePathname()`.
2. **Returning to a fixed-spread reading can deal extra cards.** `drawnCount` and `pendingCards` in `SpreadReadingView` reset on remount while the active reading stays in the store. Drawing, switching language in the navbar and drawing again adds a second set of cards to filled positions, possibly with repeats. Found by reading the code; not reproduced in a browser.
3. **Favicon and Apple touch icon are 404s in production.** `metadata.icons` in `src/app/layout.tsx` omits the base path.
4. **URLs with a trailing slash are 404s, and the custom 404 redirect is never published.** Next.js writes its own `out/404.html` over `public/404.html`. The custom file also redirects to `/arke-tarot/en/`, itself a 404, so restoring it unchanged would cause a redirect loop.
5. **Some service worker cache rules never match.** The `/_next/...` patterns in `next.config.ts` are anchored with `^\/`, but Workbox tests regular expressions against the full URL. Precaching covers most of these files. Offline use is limited to recently visited pages, while the Help page says everything works offline.

## Text and Accessibility

6. **Untranslated English text:** the subtitle in `reading/page.tsx`, "Reading not found." in `LogDetailView`, tooltips and label in `SpreadCanvas`, and `aria-label`s in `ThemeToggle`, `Modal` and `CopyPromptModal`. Card keywords exist only in English.
7. **`<html lang>` is always `en`,** including on Spanish pages.
8. **Card image `alt` text is the card ID** (`ar00`), not the card's name.
9. **In-app text is out of date:** About lists a Five-Card spread that does not exist. Help mentions a shuffle step and a "Copy Interpretation Prompt" button; there is no shuffle step and the button reads "AI Prompt".
10. **Fonts load from Google on every page.** This exposes visitors' IP addresses to Google, which sits badly with the privacy statement. Self-hosting Cinzel would fix it.

## Technical Debt

11. No automated tests or linting. `deck.ts`, `cardGeometry.ts`, `buildCopyPrompt.ts` and `normalizeLegacyReading` are pure and good first targets, as is a check that message keys match.
12. Unused code: AI providers and `@anthropic-ai/sdk`, `middleware.ts`, the `custom` palette, `previewLayout`, `getAllReadings`/`getReadingById`, `removeDrawnCard`, and several message keys.
13. Duplication: canvas drawing (live and snapshot), theme application (three places), `ToggleSwitch` (two), AI types (two), and image paths (`cards.ts` and `cardImages.ts`).
14. Canvas colours are hard-coded to the Midnight purple and ignore the selected palette.
15. The `system` theme does not follow operating system changes until the page reloads.
16. `Modal` uses `animate-in` classes, but no animation plugin is installed, so they do nothing.
