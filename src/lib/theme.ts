import type { ColorPalette, ThemeMode } from '@/types';

export type ResolvedTheme = 'light' | 'dark';

export const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

export function resolveTheme(mode: ThemeMode, systemIsDark: boolean): ResolvedTheme {
  if (mode === 'system') return systemIsDark ? 'dark' : 'light';
  return mode;
}

export function applyTheme(theme: ResolvedTheme, palette: ColorPalette) {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-palette', palette);
}

/**
 * Inline script that does the same before React loads, to prevent a flash of the wrong theme.
 * It runs before any module, so it repeats resolveTheme and applyTheme. Keep them in step.
 */
export const themeInitScript = `
(function() {
  var mode = 'dark', palette = 'midnight';
  try {
    var settings = JSON.parse(localStorage.getItem('tarot-settings')).state.settings;
    mode = settings.themeMode || mode;
    palette = settings.colorPalette || palette;
  } catch (e) {}
  if (mode === 'system') mode = window.matchMedia('${SYSTEM_DARK_QUERY}').matches ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  document.documentElement.setAttribute('data-palette', palette);
})();
`;
