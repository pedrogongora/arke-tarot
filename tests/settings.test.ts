import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, migrateSettings } from '@/store/settingsSlice';

describe('migrateSettings', () => {
  it('keeps user choices and drops the AI fields, including any API key', () => {
    const { settings } = migrateSettings({
      settings: {
        locale: 'es',
        themeMode: 'light',
        colorPalette: 'forest',
        reversalEnabled: false,
        reversalChance: 0,
        aiProvider: 'claude',
        aiApiKey: 'secret',
        aiModel: 'x',
      },
    });
    expect(settings).toEqual({
      locale: 'es',
      themeMode: 'light',
      colorPalette: 'forest',
      reversalEnabled: false,
      reversalChance: 0,
    });
  });

  it('replaces the removed custom palette', () => {
    const { settings } = migrateSettings({
      settings: { ...DEFAULT_SETTINGS, colorPalette: 'custom', customPaletteHex: { primary: '#fff' } },
    });
    expect(settings).toEqual(DEFAULT_SETTINGS);
  });

  it('treats a saved English locale as not chosen, because it used to be the default', () => {
    const { settings } = migrateSettings({ settings: { locale: 'en', themeMode: 'light' } });
    expect(settings).toEqual({ ...DEFAULT_SETTINGS, locale: null, themeMode: 'light' });
  });

  it('falls back to defaults for missing or empty data', () => {
    expect(migrateSettings(null)).toEqual({ settings: DEFAULT_SETTINGS });
    expect(migrateSettings({ settings: { locale: 'es' } }).settings).toEqual({ ...DEFAULT_SETTINGS, locale: 'es' });
  });
});
