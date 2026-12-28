# AI Integration

## Copying a Prompt

The app never calls an AI service. The user copies a generated prompt and pastes it into an assistant of their choice.

1. `CopyPromptModal` opens from an active reading (`ReadingActions`) or a saved one (`ReadingDetail`).
2. It translates the spread, positions and cards into `ResolvedCard[]`, using the upright or reversed meaning as drawn.
3. `buildCopyPrompt()` in `src/lib/ai/buildCopyPrompt.ts` builds the text: role, spread, cards, optional reflections, interpretation guidelines.
4. The user can include or edit their reflections, preview the prompt, and copy it. Edits in the modal do not change the reading's notes.

Prompt text is written inline in English and Spanish in `buildCopyPrompt.ts`, not in `messages/`. Change both languages together. The function is pure and receives already-translated strings.

## Calling Providers Directly

An earlier design had the app call AI providers; that code has been removed. A static export has no server routes, so reviving the idea means either:

- **Calling providers from the browser** with the user's own key. The key would be exposed to any script on the page, and provider CORS rules apply.
- **Adding a separate backend**, which changes the hosting model.

Either option contradicts the in-app statement that nothing is sent to a server, so that text would need to change too.

Saved readings may still hold an `aiInterpretation` from older versions. `ReadingDetail` displays it; nothing creates new ones.
