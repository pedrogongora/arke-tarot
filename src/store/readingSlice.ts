import { v4 as uuid } from 'uuid';
import type { Reading, DrawnCard, SpreadDefinition } from '@/types';

export interface ReadingSlice {
  activeReading: Reading | null;
  activeSpread: SpreadDefinition | null;
  isDirty: boolean;

  initReading: (spread: SpreadDefinition) => void;
  addDrawnCard: (drawnCard: DrawnCard) => void;
  updateCardPosition: (cardId: string, normalizedX: number, normalizedY: number) => void;
  setNotes: (notes: string) => void;
  markSaved: () => void;
  clearReading: () => void;
}

export function createReadingSlice(
  set: (fn: (state: ReadingSlice) => Partial<ReadingSlice>) => void,
): ReadingSlice {
  return {
    activeReading: null,
    activeSpread: null,
    isDirty: true,

    initReading: (spread) => {
      set(() => ({
        activeSpread: spread,
        activeReading: {
          id: uuid(),
          spreadId: spread.id,
          spreadNameKey: spread.nameKey,
          drawnCards: [],
          notes: '',
          createdAt: new Date().toISOString(),
        },
        isDirty: true,
      }));
    },

    addDrawnCard: (drawnCard) => {
      set((s) => {
        if (!s.activeReading) return {};
        return {
          activeReading: {
            ...s.activeReading,
            drawnCards: [...s.activeReading.drawnCards, drawnCard],
          },
          isDirty: true,
        };
      });
    },

    updateCardPosition: (cardId, normalizedX, normalizedY) => {
      set((s) => {
        if (!s.activeReading) return {};
        return {
          activeReading: {
            ...s.activeReading,
            drawnCards: s.activeReading.drawnCards.map((dc) =>
              dc.card.id === cardId
                ? { ...dc, canvasX: normalizedX, canvasY: normalizedY }
                : dc
            ),
          },
          isDirty: true,
        };
      });
    },

    setNotes: (notes) => {
      set((s) => {
        if (!s.activeReading) return {};
        return { activeReading: { ...s.activeReading, notes }, isDirty: true };
      });
    },

    markSaved: () => set(() => ({ isDirty: false })),

    clearReading: () => {
      set(() => ({ activeReading: null, activeSpread: null, isDirty: true }));
    },
  };
}
