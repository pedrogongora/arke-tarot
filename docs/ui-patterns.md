# UI Patterns

## App Shell

`AppShell` renders the sticky `Navbar` (`h-14`, 3.5rem) above `<main>`. Full-height views subtract it: `h-[calc(100vh-3.5rem)]`. Navigation collapses below `md` into a floating menu, rendered beside `<header>` because a backdrop blur inside another has no effect. Links come from the `NAV_LINKS` array in `Navbar.tsx`; the card library is linked from Home only.

## Page Templates

**Static page** (home, help, about, card library):

```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server';

interface ExamplePageProps {
  params: Promise<{ locale: string }>;
}

export default async function ExamplePage({ params }: ExamplePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);   // before any translation call
  const t = await getTranslations('example');

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-foreground mb-6">{t('title')}</h1>
    </div>
  );
}
```

**Dynamic route with interaction** (`reading/[spreadId]`): the server `page.tsx` exports `generateStaticParams` for every locale and ID, calls `notFound()` for unknown IDs, and passes the ID to a client `*View.tsx` in the same folder.

**Browser-only data** (`log`): a client page reads `useSearchParams()` in an inner component wrapped in `<Suspense>`.

Content widths: `max-w-xl` settings, `max-w-2xl` text and card detail, `max-w-3xl` log, `max-w-5xl` card library, `max-w-7xl` spread selector.

## Reading View Layout

Active and saved readings share `SpreadStage`: the canvas fills the screen, under the navbar, and everything else floats over it in the `glass` style. The full design and gesture table are in [design/README.md](design/README.md).

| Breakpoint | Cards, notes and actions |
|---|---|
| Below `lg` | `BottomSheet` with three heights: 72 px, 50% and 92% |
| `lg` and up | `CardPanel` on the right (360 px), which collapses to a tab on the edge |

- The header pill (`HeaderPill`) holds the title, progress and draw buttons. It collapses.
- Only the panel or the sheet is mounted, because rows are found by `panel-card-<cardId>` element IDs. State that must survive a resize belongs in the view or a store.
- The view owns the selected card. Selecting on the canvas or in the list highlights both, and the list scrolls to the card's row inside the nearest `[data-scroll-body]`.
- `SpreadStage` passes the covered area to the canvas as `insets`, used to fit the spread and place the zoom controls.
- `fixed` elements inside a `glass` element are positioned relative to it. Overlays opened from one must use `Modal` or a portal to `<body>`.

## Shared Components

| Component | Use |
|---|---|
| `Button` | `variant`: primary, secondary, ghost, danger. `size`: sm, md, lg |
| `Modal` | Native `<dialog>` with `open`, `onClose`, `title`. Handles Escape and backdrop clicks |
| `BottomSheet` | Mobile sheet; the parent holds its `snap` (`peek`, `half`, `full`) |
| `ChevronIcon` | `direction`: down, up, left, right |
| `ToggleSwitch` | On/off setting; wrap it in a `<label>` |
| `CardImage` | Card art with base path, sizing and reversal. Prefer it to raw `next/image` |
| `CardDetail` | A drawn card in its position; `compact` for list rows |

`CopyPromptModal` predates this pattern: it builds its own overlay as a bottom sheet on mobile. Use `Modal` for new dialogs.

## Visual Style

- Surfaces: `rounded-xl border border-border bg-surface`. Interactive cards add `hover:border-primary` and a faint primary shadow.
- Section labels: `text-xs font-semibold uppercase tracking-wide` (or `tracking-widest`) in `text-muted` or `text-primary`.
- Hierarchy: `text-foreground` for content, `text-muted` for secondary text, `text-accent` for ornaments and position labels.
- Ornaments are the characters ✦ and ◆. Icons are inline SVG with `stroke="currentColor"`.
- Text uses the system font. Cinzel is for the logo only. `next/font/google` downloads it during the build and serves it from this site, so builds need internet access.
- Destructive actions ask for confirmation inline, not in a dialog.

## Accessibility

- Icon-only buttons need a translated `aria-label`.
- Clickable containers that cannot be a `<button>` because they hold other controls use `role`, `tabIndex={0}` and `onKeyDown` (see `ReadingCard`, `ReadingPanel`).
- `:focus-visible` has a global outline; if you remove it, supply a ring as `Button` does.
- The canvas is not keyboard accessible. Anything shown there must also be available in the panel.
