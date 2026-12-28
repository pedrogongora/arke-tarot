import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { resolveTheme, themeInitScript } from '@/lib/theme';

function runInitScript(stored: string | null, systemIsDark = false) {
  const attributes: Record<string, string> = {};
  runInNewContext(themeInitScript, {
    localStorage: { getItem: () => stored },
    window: { matchMedia: () => ({ matches: systemIsDark }) },
    document: { documentElement: { setAttribute: (k: string, v: string) => (attributes[k] = v) } },
  });
  return [attributes['data-theme'], attributes['data-palette']];
}

const saved = (themeMode: string, colorPalette: string) =>
  JSON.stringify({ state: { settings: { themeMode, colorPalette } } });

describe('themeInitScript', () => {
  it('applies saved settings', () => {
    expect(runInitScript(saved('light', 'forest'))).toEqual(['light', 'forest']);
  });

  it('falls back to dark midnight without usable settings', () => {
    for (const stored of [null, 'not json', '{}']) {
      expect(runInitScript(stored)).toEqual(['dark', 'midnight']);
    }
  });

  it('resolves the system theme like resolveTheme', () => {
    for (const isDark of [true, false]) {
      expect(runInitScript(saved('system', 'forest'), isDark)[0]).toBe(resolveTheme('system', isDark));
    }
  });
});
