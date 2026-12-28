# Canvas-first UI redesign

Interactive design prototype for making the spread canvas the whole screen, with every
other control floating above it. **Implemented** in `SpreadStage` and the canvas hooks.
This folder is design reference only: nothing here ships in the app. The prototype fakes
the canvas with DOM elements; the real app uses its Canvas 2D renderer (`drawSpread.ts`).

## Where the app differs from the prototype

- Spreads are laid out in a fixed 4:3 world, so a portrait screen does not stretch them.
- Zoom limits are relative to the fit zoom: 0.4× to 5×.
- The zoom cluster moves left of the open panel, and above the sheet at peek and half.
- Tapping the bar of an open sheet closes it. The prototype only opens it.
- A second finger or a cancelled touch abandons a card drag. Dragged cards keep their offset
  from the pointer.
- Double-click is handled only as a double-tap, without the prototype's separate fit.
- Log detail has a Back link in the header pill, and the "New" action stays.

## Viewing the prototype

```bash
npm run design   # serves the repo root on http://localhost:3001
```

Open <http://localhost:3001/docs/design/ui-redesign.html>. Serving the repo root makes
the real card images in `public/cards/` resolve. To test touch gestures for real, open
the same URL from a phone on the same network using the machine's LAN IP. Opening the
file directly (`file://`) also works; card faces fall back to gradient placeholders.

Prototype-only chrome (not part of the design): the floating **screen switcher**
(Reading / Free spread / Log detail) and the ☾/☀ theme toggle in the navbar. Buttons
that are out of scope show a "prototype, not wired" toast.

## Layout

The canvas is a full-viewport layer, edge to edge, running underneath a translucent
navbar. The navbar keeps the real `Navbar` behaviour: inline links on desktop, a
hamburger menu on mobile that opens a glass dropdown over the canvas. The `canvas-bg-texture` dot grid becomes the page background — there is no
bordered canvas box anymore. All other UI floats on top in a shared glass style
(`bg-surface/75`, `border-border/60`, `backdrop-blur`), matching the existing zoom
cluster.

### Desktop (≥ 1024px)

| Element | Position | Contents |
|---|---|---|
| Header pill | top-left | Spread name, progress dots + counter, Draw / Draw all (reading) or + Add card (free). Log detail: title, date, description, Copy AI prompt. **Collapsible**: a chevron in the title row folds the body (meta, description, buttons) away, leaving just name + progress. |
| Card panel | right edge, inset, full height | Spread description, card list (today's `ReadingPanel` rows), notes, actions. Internally scrollable. |
| Panel collapse | chevron in panel header | Collapses the panel off-screen; a slim edge tab with the card count remains. Selecting a card on the canvas reopens it. |
| Zoom cluster | bottom-right | + / − / fit / copy PNG. Same as today, 40px hit targets (was 28px). |

Collapsing or opening the panel **re-fits the viewport** to the newly available area —
fit-to-spread always accounts for the open panel width.

### Mobile (< 1024px)

| Element | Position | Contents |
|---|---|---|
| Header pill | top-left | Same as desktop, including the Draw / Add card buttons — there is no separate draw button at the bottom, so the canvas and zoom cluster stay clear. Collapsible; **starts collapsed in log detail** (its body — date, description, Copy prompt — is tall), expanded in reading/free. |
| Bottom sheet | bottom, full width | Card list + notes + actions. Snap points: **peek** (72px bar: selected/last card name + count), **half** (50%), **full** (92%). |
| Zoom cluster | bottom-right, above the sheet | Same as desktop. |

Sheet behaviour: drag the grab bar; release snaps to the nearest point, a fling moves
one snap in the fling direction; tapping the peek bar opens to half. Tapping a card on
the canvas opens the sheet to **half**, scrolled to that card's row.

### Log detail view

Same canvas-first treatment as the reading view (today it is a 256–320px box in a
narrow column). Metadata lives in the header pill; card details, notes, AI
interpretation and Delete live in the panel/sheet.

## Gesture model

| Gesture | Where | Result |
|---|---|---|
| One-finger / mouse drag | anywhere, **including on a card** | Pan. Release with velocity → momentum fling with friction decay. |
| Tap / click on card | any view | Select: glow on canvas, panel/sheet opens scrolled to its row. |
| Tap on empty space | any view | Deselect; collapse an open fan. |
| Tap on a pile (≥ 2 overlapping cards) | any view | **Fan out**: the pile spreads in an arc at the tap point, labels shown. Tap one to select it (fan collapses); tap elsewhere to just collapse. View-only — stored positions don't change. |
| Hover (mouse) over a covered card | any view | **Peek**: topmost card under the cursor lifts (scale 1.06, shadow, on top) while hovered. |
| Press-hold ~300ms (touch) | on a card | Peek. In a free spread the lifted card is now "grabbed": moving the finger **drags the card**. Moving before the hold completes pans instead. |
| Mouse drag on a card | free spread | A click (released within the slop radius) selects; moving past the slop drags the card — no hold needed, hover already disambiguates. |
| Pinch | anywhere | Zoom anchored at the midpoint. Rubber-band resistance past min/max zoom; snaps back on release. |
| Double-tap / double-click | anywhere | Zoom in 2× at the point; if already zoomed past fit, return to fit. |
| Wheel | anywhere | Zoom at cursor (as today). |
| Re-center chip | appears bottom-center when the spread is fully off-screen | Tap → fit. |

Key change from today's `useCanvasInteraction`: **single-finger pan no longer requires
starting on empty space**. Tap-vs-pan is resolved by an 8px slop radius, and card
dragging on touch moves behind the press-hold handshake.

## Mapping to the real code (original checklist)

| Prototype piece | Real code to change |
|---|---|
| Full-viewport canvas, floating pill/panel | `SpreadReadingView.tsx` — replace the flex split (44vh strip / side column) with a canvas layer + absolutely positioned overlays. `Navbar` stays; consider `bg-background/80` translucency over the canvas. |
| Header pill (name, progress, draw buttons, collapse chevron) | Extracted from the current header row + progress bar in `SpreadReadingView.tsx`; collapse state is local UI state, defaulting to collapsed on mobile log detail. |
| Floating card panel + collapse tab | Wraps the existing `ReadingPanel`, `ReadingNotes`, `ReadingActions` in a positioned glass container; collapse state is local UI state. |
| Bottom sheet (peek/half/full) | New `ui/BottomSheet` component (pointer-event drag + snap logic is in the prototype's `sheetGrab` handlers). Replaces the mobile lower half. |
| Log detail full-canvas layout | `LogDetailView.tsx` / `ReadingDetail.tsx` — same overlay layout, read-only. |
| Pan-from-anywhere, slop, hold-to-drag, momentum, double-tap, rubber-band pinch | `useCanvasInteraction.ts` — the prototype's single `pointerdown/move/up` state machine (`press → pan | card-drag | tap`, plus pinch) replaces the separate mouse/touch handlers. |
| Fit accounting for panel/sheet | `fitToSpread` in `SpreadCanvas.tsx` — subtract overlay insets from the available rect instead of fitting to the full canvas. |
| Fan-out and peek | New view-layer state in `SpreadCanvas` (temporary offsets/z-order passed into `drawSpread` — like `DragState`, never persisted). Hit-testing for piles already exists (`findCardAt` loops all cards; collect all hits instead of the first). |
| Re-center chip | Small overlay in `SpreadCanvas`, driven by comparing the content bbox against the viewport each frame. |
| Larger zoom buttons | `SpreadCanvas.tsx` zoom cluster: `w-7 h-7` → `w-10 h-10`. |

Constraints to respect when implementing: all visible text through `messages/{en,es}.json`;
semantic color tokens only; pan/zoom/drag state stays in refs; saved-reading format
untouched (fan-out and peek are view-only).
