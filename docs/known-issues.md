# Known Issues

Found in the code review of 2026-12-27. Remove entries as they are fixed.

## Bugs

1. **The `/` redirect ignores the saved language.** `src/app/(root)/page.tsx` uses the browser's language even if another was chosen in the app, so the installed app, which starts at `/`, can open in the wrong one. `settings.locale` cannot simply be trusted: it is saved as `en` whenever any setting changes, whether or not a language was chosen.

## Technical Debt

2. Tests cover pure logic and data only; there are no component or browser tests.
3. Card pages kept for offline use can lose their styling after a deployment that changes the CSS, until they are visited online again.
