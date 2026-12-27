# Known Issues

Found in the code review of 2026-12-27. Remove entries as they are fixed.

## Bugs


## Text and Accessibility

6. **Untranslated English text:** the subtitle in `reading/page.tsx`, "Reading not found." in `LogDetailView`, tooltips and label in `SpreadCanvas`, and `aria-label`s in `ThemeToggle`, `Modal` and `CopyPromptModal`. Card keywords exist only in English.
8. **Card image `alt` text is the card ID** (`ar00`), not the card's name.
9. **In-app text is out of date:** About lists a Five-Card spread that does not exist. Help mentions a shuffle step and a "Copy Interpretation Prompt" button; there is no shuffle step and the button reads "AI Prompt".

## Technical Debt

11. Tests cover pure logic and data only; there are no component or browser tests. CI does not run the tests or linter.
12. Unused code: AI providers and `@anthropic-ai/sdk`, `middleware.ts`, the `custom` palette, `previewLayout`, `getAllReadings`/`getReadingById`, `removeDrawnCard`, and several message keys.
13. Duplication: canvas drawing (live and snapshot), theme application (three places), `ToggleSwitch` (two), AI types (two), and image paths (`cards.ts` and `cardImages.ts`).
14. Canvas colours are hard-coded to the Midnight purple and ignore the selected palette.
15. The `system` theme does not follow operating system changes until the page reloads.
16. `Modal` uses `animate-in` classes, but no animation plugin is installed, so they do nothing.
