'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import {
  applyThemeToDom,
  createSettingsSlice,
  migrateSettings,
  SETTINGS_VERSION,
  type SettingsSlice,
} from './settingsSlice';
import { createLogSlice, type LogSlice } from './logSlice';
import { createReadingSlice, type ReadingSlice } from './readingSlice';
import { normalizeLegacyReading } from '@/lib/storage/readingLog';

// ── Settings store (persisted) ────────────────────────────────────
type SettingsState = SettingsSlice;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => createSettingsSlice(set as Parameters<typeof createSettingsSlice>[0], get),
    {
      name: 'tarot-settings',
      version: SETTINGS_VERSION,
      migrate: (persisted) => migrateSettings(persisted) as SettingsState,
      onRehydrateStorage: () => (state) => {
        // Re-apply theme to DOM after rehydration from localStorage
        if (state?.settings) applyThemeToDom(state.settings.themeMode, state.settings.colorPalette);
      },
    }
  )
);

// ── Log store (persisted) ─────────────────────────────────────────
type LogState = LogSlice;

export const useLogStore = create<LogState>()(
  persist(
    (set, get) => createLogSlice(set as Parameters<typeof createLogSlice>[0], get),
    {
      name: 'tarot-log',
      version: 1,
      migrate: (persisted, version) => {
        const state = persisted as LogState;
        if (version < 1 && state?.readings) {
          return { ...state, readings: state.readings.map(normalizeLegacyReading) };
        }
        return state;
      },
    }
  )
);

// ── Reading store (not persisted — active session only) ───────────
type ReadingState = ReadingSlice;

export const useReadingStore = create<ReadingState>()(
  (set) => createReadingSlice(set as Parameters<typeof createReadingSlice>[0])
);

// Convenience selector hooks
export const useSettings = () => useSettingsStore((s) => s.settings);
export const useSettingsActions = () =>
  useSettingsStore(
    useShallow((s) => ({
      updateSettings: s.updateSettings,
      setTheme: s.setTheme,
      setLocale: s.setLocale,
    }))
  );

export const useReadings = () => useLogStore((s) => s.readings);
export const useLogActions = () =>
  useLogStore(
    useShallow((s) => ({
      addReading: s.addReading,
      deleteReading: s.deleteReading,
      updateReading: s.updateReading,
      getReading: s.getReading,
    }))
  );
