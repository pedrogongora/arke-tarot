# Data Models

Shared interfaces are in `src/types/index.ts`.

## Card

Represents a single tarot card. The `id` field is the canonical identifier used everywhere.

```typescript
interface Card {
  id: string;          // 'ar00'–'ar21', 'cups01'–'cups14', 'pents01'–'pents14', 'swords01'–'swords14', 'wands01'–'wands14'
  suit: Suit;          // 'major' | 'cups' | 'pentacles' | 'swords' | 'wands'
  number: number;      // 0–21 for major arcana, 1–14 for minor arcana
  nameKey: string;     // i18n key e.g. 'cards.ar00.name'
  uprightKey: string;  // i18n key e.g. 'cards.ar00.upright'
  reversedKey: string; // i18n key e.g. 'cards.ar00.reversed'
  descriptionKey: string;
  element?: 'fire' | 'water' | 'air' | 'earth' | 'spirit';
}
```

The image is found from the ID with `cardImageSrc()` in `src/data/cardImages.ts`, which includes the base path. Readings saved by older versions carry extra `imagePath` and `keywords` fields on their cards; ignore them.

## SpreadPosition

One position slot in a spread layout. Coordinates are normalized (0–1) and mark the card centre. See [spreads.md](spreads.md#coordinates).

```typescript
interface SpreadPosition {
  id: string;           // e.g. 'past', 'present', 'future', 'house-1'
  labelKey: string;     // i18n key for the position name
  descriptionKey: string; // i18n key explaining what this position means
  x: number;            // 0 = left edge, 1 = right edge
  y: number;            // 0 = top edge, 1 = bottom edge
  rotation?: number;    // degrees; 90 for the crossing card in Celtic Cross
}
```

## SpreadDefinition

Describes a complete spread. Adding a new spread is adding one of these to `data/spreads.ts`.

```typescript
interface SpreadDefinition {
  id: string;             // URL-safe slug: 'celtic-cross', 'one-card', 'free-reading'
  nameKey: string;
  descriptionKey: string;
  cardCount: number;      // 0 for free-reading (variable)
  positions: SpreadPosition[];
  isFreeReading: boolean;
  minCards?: number;      // free-reading only
  maxCards?: number;
}
```

## DrawnCard

A card that has been drawn into a specific spread position.

```typescript
interface DrawnCard {
  position: SpreadPosition;
  card: Card;
  isReversed: boolean;
  canvasX?: number;    // normalized to canvas size (free-reading mode only)
  canvasY?: number;
  userLabel?: string;  // custom label (free-reading mode only)
}
```

## Reading

A reading session. The active one is held in memory; saved ones go to the log.

Saved readings embed complete `Card` and `SpreadPosition` objects, so later changes to IDs or message keys do not reach them. See [Renaming or Removing a Spread](spreads.md#renaming-or-removing-a-spread).

```typescript
interface Reading {
  id: string;          // UUID v4
  spreadId: string;
  spreadNameKey: string;  // i18n key, kept so the log can show the name
  drawnCards: DrawnCard[];
  notes: string;
  createdAt: string;   // ISO 8601
  aiInterpretation?: AIResponse;
}
```

## UserSettings

Persisted to localStorage via Zustand's `persist` middleware. `locale` is the language chosen in the app, or `null` if none was. Only the `/` redirect reads it; the URL decides which language is shown. Version 1 of the store dropped the old AI and custom palette fields, and version 2 made `locale` nullable; see `migrateSettings` in `src/store/settingsSlice.ts`. When adding a field, give it a default in `DEFAULT_SETTINGS` and raise `SETTINGS_VERSION` so existing users receive it.

```typescript
interface UserSettings {
  locale: 'en' | 'es' | null;
  themeMode: 'light' | 'dark' | 'system';
  colorPalette: 'midnight' | 'forest' | 'crimson' | 'celestial';
  reversalEnabled: boolean;
  reversalChance: number;  // 0–1, probability a drawn card is reversed (default 0.33)
}
```

## AIResponse

Nothing creates these any more, but the log shows `Reading.aiInterpretation` if an older reading has one.

```typescript
interface AIResponse {
  text: string;
  provider: string;
  model: string;
  generatedAt: string;
}
```
