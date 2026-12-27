# AI Integration

## Current Behaviour: Copy a Prompt

The app never calls an AI service. The user copies a generated prompt and pastes it into an assistant of their choice.

1. `CopyPromptModal` opens from an active reading (`ReadingActions`) or a saved one (`ReadingDetail`).
2. It translates the spread, positions and cards into `ResolvedCard[]`, using the upright or reversed meaning as drawn.
3. `buildCopyPrompt()` in `src/lib/ai/buildCopyPrompt.ts` builds the text: role, spread, cards, optional reflections, interpretation guidelines.
4. The user can include or edit their reflections, preview the prompt, and copy it. Edits in the modal do not change the reading's notes.

Prompt text is written inline in English and Spanish in `buildCopyPrompt.ts`, not in `messages/`. Change both languages together. The function is pure and receives already-translated strings.

## Unused Code

An earlier design had the app call AI providers directly. These parts remain but nothing starts them:

| Code | State |
|---|---|
| `lib/ai/factory.ts` | `getProvider()` is never called |
| `lib/ai/providers/claude.ts` | Implemented with `@anthropic-ai/sdk`, never called |
| `lib/ai/providers/openai.ts`, `deepseek.ts` | Stubs that throw |
| `lib/ai/buildPrompt.ts` | Used only by the Claude provider |
| `InterpretationBlock`, AI fields in `readingSlice` | Mounted, but the status always stays `idle` |
| `aiProvider`, `aiApiKey`, `aiModel` settings | No UI |

There is no `/api/interpret` route, and a static export cannot have one. Before reviving direct calls, decide between:

- **Calling providers from the browser** with the user's own key. The key would be exposed to any script on the page, and provider CORS rules apply.
- **Adding a separate backend**, which changes the hosting model.

Either option contradicts the in-app statement that nothing is sent to a server, so that text would need to change too.

`AIRequest`, `AIResponse` and `AIProvider` are declared in both `src/types/index.ts` and `src/lib/ai/types.ts`. The AI code uses the second, whose `AIRequest` also has the resolved text fields.
