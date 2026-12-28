export type Suit = 'major' | 'cups' | 'pentacles' | 'swords' | 'wands';
export type Element = 'fire' | 'water' | 'air' | 'earth' | 'spirit';

export interface Card {
  id: string;
  suit: Suit;
  number: number;
  nameKey: string;
  uprightKey: string;
  reversedKey: string;
  descriptionKey: string;
  element?: Element;
}

export interface SpreadPosition {
  id: string;
  labelKey: string;
  descriptionKey: string;
  x: number;
  y: number;
  rotation?: number;
}

export interface SpreadDefinition {
  id: string;
  nameKey: string;
  descriptionKey: string;
  cardCount: number;
  positions: SpreadPosition[];
  isFreeReading: boolean;
  minCards?: number;
  maxCards?: number;
}

export interface DrawnCard {
  position: SpreadPosition;
  card: Card;
  isReversed: boolean;
  canvasX?: number;
  canvasY?: number;
  userLabel?: string;
}

export interface Reading {
  id: string;
  spreadId: string;
  spreadNameKey: string;
  drawnCards: DrawnCard[];
  notes: string;
  createdAt: string;
  aiInterpretation?: AIResponse;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type ColorPalette = 'midnight' | 'forest' | 'crimson' | 'celestial';
export type SupportedLocale = 'en' | 'es';

export interface UserSettings {
  /** The language chosen in the app, or null if none was. The URL decides which one is shown. */
  locale: SupportedLocale | null;
  themeMode: ThemeMode;
  colorPalette: ColorPalette;
  reversalEnabled: boolean;
  reversalChance: number;
}

/** The app no longer creates these, but the log still shows them on readings that have one. */
export interface AIResponse {
  text: string;
  provider: string;
  model: string;
  generatedAt: string;
}
