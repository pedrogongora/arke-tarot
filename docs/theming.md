# Theming System

## Overview

Themes are driven entirely by CSS custom properties. Switching theme or palette requires only changing two HTML attributes (`data-theme`, `data-palette`) on `<html>`. Components need no changes. The exception is the canvas, whose colours are hard-coded in `useCanvasRenderer.ts`.

## CSS Custom Properties

`src/app/globals.css` defines design tokens per theme/palette combination:

```css
:root[data-theme="light"][data-palette="midnight"] {
  --background: #f8f6f0;
  --surface:    #ffffff;
  --primary:    #2a1f5e;
  --accent:     #c9a84c;
  --foreground: #1a1a2e;
  --muted:      #6b6b8a;
  --border:     #d4d0e0;
  --card-back:  #2a1f5e;
}
```

The `@theme inline` block in `globals.css` maps these to Tailwind utility classes:

```css
@theme inline {
  --color-background: var(--background);
  --color-surface:    var(--surface);
  --color-primary:    var(--primary);
  --color-accent:     var(--accent);
  --color-foreground: var(--foreground);
  --color-muted:      var(--muted);
  --color-border:     var(--border);
  --color-card-back:  var(--card-back);
}
```

This lets you write: `bg-background`, `text-primary`, `border-border`, `text-muted`, etc.

## Palettes

Four built-in palettes, each with light and dark variants:

| Palette | Mood |
|---|---|
| `midnight` | Deep purple / gold — classic mystical |
| `forest` | Dark green / copper — nature-grounded |
| `crimson` | Deep red / ivory — passionate |
| `celestial` | Indigo / silver — cosmic |
| `custom` | User-defined primary, surface, accent colors. Supported in code but not offered in Settings; its other tokens are dark only |

## No-Flash on Load

A small inline `<script>` in `src/components/layout/RootDocument.tsx` runs before React hydration. Simplified (the real script also applies custom colours and falls back to dark/midnight):

```html
<script dangerouslySetInnerHTML={{ __html: `
  (function() {
    try {
      var s = JSON.parse(localStorage.getItem('tarot-settings') || '{}');
      var state = s.state || {};
      var settings = state.settings || {};
      var mode = settings.themeMode || 'dark';
      var palette = settings.colorPalette || 'midnight';
      if (mode === 'system') {
        mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.documentElement.setAttribute('data-theme', mode);
      document.documentElement.setAttribute('data-palette', palette);
    } catch(e) {}
  })();
` }} />
```

This prevents any flash of the wrong theme on page load/reload.

## Changing Theme at Runtime

The `ThemeToggle` component and settings page both call `setTheme(mode, palette?)` from `useSettingsActions()`. The slice's `applyThemeToDom` also updates `document.documentElement` directly:

```typescript
document.documentElement.setAttribute('data-theme', resolvedMode);
document.documentElement.setAttribute('data-palette', palette);
```

Changing language remounts `<html>` and resets its attributes; `ThemeSync` in `AppShell` reapplies the theme before paint.

The same logic exists in three places that must stay in step: the inline script in `RootDocument.tsx`, `onRehydrateStorage` in `src/store/index.ts`, and `applyThemeToDom` in `src/store/settingsSlice.ts`.

`system` mode is resolved when the theme is applied. It does not react to operating system changes while the page is open.

## Adding a Palette

1. Add light and dark token blocks to `src/app/globals.css`, defining all eight tokens
2. Add the name to `ColorPalette` in `src/types/index.ts`
3. Add it to `PALETTES` and `PALETTE_COLORS` in `src/app/[locale]/settings/page.tsx`
4. Add `settings.palette.<name>` to both message files

## Custom Palette

When `colorPalette === 'custom'`, three CSS custom properties are set as inline styles on `document.documentElement`:

```typescript
document.documentElement.style.setProperty('--primary', customPaletteHex.primary);
document.documentElement.style.setProperty('--surface', customPaletteHex.surface);
document.documentElement.style.setProperty('--accent', customPaletteHex.accent);
```

These override the palette-specific values because inline styles have higher specificity than `[data-palette]` selectors.
