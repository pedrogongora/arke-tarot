# Spread System

## How It Works

Spreads are `SpreadDefinition` objects in `src/data/spreads.ts`. The canvas, reading panel, selector preview and prompt builder work from the definition, so fixed spreads need no code of their own. Free Reading is the one exception: components branch on `isFreeReading`.

## Predefined Spreads

| id | Cards | `previewLayout` |
|---|---|---|
| `one-card` | 1 | linear |
| `two-card` | 2 | linear |
| `three-card-ppf` | 3 | linear |
| `three-card-sao` | 3 | linear |
| `celtic-cross` | 10 | cross |
| `horseshoe` | 7 | free |
| `zodiac` | 12 | circle |
| `yearly-calendar` | 13 | circle |
| `free-reading` | 1–78 | free |

`previewLayout` is required by the type but nothing reads it; previews are drawn from `positions`.

## Adding a Fixed Spread

1. Add an object to `SPREAD_DEFINITIONS`. Array order is display order.
2. Add the name, description and position text to `messages/en.json` and `messages/es.json`.

The selector, static routes and canvas pick it up automatically.

```typescript
{
  id: 'my-new-spread',          // becomes /reading/my-new-spread; permanent once released
  nameKey: 'spreads.myNewSpread.name',
  descriptionKey: 'spreads.myNewSpread.description',
  cardCount: 1,                 // must equal positions.length
  isFreeReading: false,
  previewLayout: 'linear',
  positions: [
    {
      id: 'focus',              // unique within the spread
      labelKey: 'spreads.myNewSpread.positions.focus',
      descriptionKey: 'spreads.myNewSpread.positions.focusDesc',
      x: 0.5, y: 0.5
    },
  ]
}
```

Cards are dealt in `positions` order. Labels are drawn under cards on the canvas, so keep them short.

## Coordinates

`x` and `y` run from 0 to 1 and mark the card's **centre**; `0,0` is the top left. `cardGeometry.ts` multiplies them by the canvas's actual width and height with no padding, so the layout stretches with the canvas. The 4:3 box applies only to the selector preview. `SpreadCanvas` then zooms and pans so the whole spread fits.

`rotation` is in degrees; Celtic Cross uses 90 for the crossing card. Reversed cards get an extra 180° at draw time from `isReversed`, so do not encode reversal in a position.

## Free Reading

`free-reading` has `cardCount: 0`, no positions, and `minCards`/`maxCards` (only `maxCards` is enforced). Each card receives:

- a synthetic `SpreadPosition` whose ID is the card ID and whose message keys are empty strings
- `canvasX` and `canvasY`, normalised 0–1 (not pixels) and updated on drag; dragging can take them outside that range
- `userLabel`, falling back to the translated "Add Card" text if left blank

Code that handles positions must allow for empty `labelKey` and `descriptionKey`.

## Renaming or Removing a Spread

Saved readings store `spreadId`, `spreadNameKey` and full position objects.

- **Rename:** extend `normalizeLegacyReading` in `src/lib/storage/readingLog.ts` and raise the `version` in the log store, updating its `migrate` condition. The `constellation` → `free-reading` rename is the example.
- **Remove:** keep the message keys. The log still shows such readings, without a canvas, but needs the text.
