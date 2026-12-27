# Known Issues

Found in the code review of 2026-12-27. Remove entries as they are fixed.

## Bugs

1. **The `/` redirect ignores the saved language.** `src/app/(root)/page.tsx` uses the browser's language even if another was chosen in the app, so the installed app, which starts at `/`, can open in the wrong one. `settings.locale` cannot simply be trusted: it is saved as `en` whenever any setting changes, whether or not a language was chosen.

## Technical Debt

11. Tests cover pure logic and data only; there are no component or browser tests. CI does not run the tests or linter.
12. Unused code: AI providers and `@anthropic-ai/sdk`, `middleware.ts`, the `custom` palette, `previewLayout`, `getAllReadings`/`getReadingById`, `removeDrawnCard`, and several message keys.
13. Duplication: canvas drawing (live and snapshot), theme application (three places), `ToggleSwitch` (two), AI types (two), and image paths (`cards.ts` and `cardImages.ts`).
14. Canvas colours are hard-coded to the Midnight purple and ignore the selected palette.
15. The `system` theme does not follow operating system changes until the page reloads.
16. `Modal` uses `animate-in` classes, but no animation plugin is installed, so they do nothing.
