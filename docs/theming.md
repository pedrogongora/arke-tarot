# Theming System

## Overview

Themes are driven entirely by CSS custom properties. Switching theme or palette requires only changing two HTML attributes (`data-theme`, `data-palette`) on `<html>`. Components need no changes. The canvas cannot use CSS classes, so it reads the same tokens through `getCanvasColors()`.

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

## No-Flash on Load

`RootDocument` renders `themeInitScript` from `src/lib/theme.ts` as an inline script. It runs before React loads, reads the saved settings and sets the two attributes. It cannot import anything, so it repeats `resolveTheme` and `applyTheme` from the same file; change them together.

## Changing Theme at Runtime

`ThemeToggle` and the settings page call `setTheme(mode, palette?)` from `useSettingsActions()`, which only updates the store. `ThemeSync`, mounted in `AppShell`, then sets the attributes on `<html>`. It also does so on mount, because changing language remounts `<html>`.

`useResolvedTheme()` returns the theme on screen, `light` or `dark`. In `system` mode it follows the operating system while the page is open. Use it, not `themeMode`, when a component needs to know which theme is showing.

## Adding a Palette

1. Add light and dark token blocks to `src/app/globals.css`, defining all eight tokens
2. Add the name to `ColorPalette` in `src/types/index.ts`
3. Add it to `PALETTES` and `PALETTE_COLORS` in `src/app/[locale]/settings/page.tsx`
4. Add `settings.palette.<name>` to both message files
