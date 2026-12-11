---
name: Eddie Cisneros
description: One long gallery wall of photographs, hung by the camera that took them.
colors:
  wall: "#e9e8e3"
  wall-dark: "#121211"
  lettering: "#141414"
  lettering-dark: "#ecebe6"
  small-text: "#5b5b57"
  small-text-dark: "#a3a29c"
  map-line: "#807f79"
  map-line-dark: "#6b6a65"
  hold: "#dcdbd5"
  hold-dark: "#1d1d1b"
typography:
  display:
    fontFamily: "Sofia Sans Extra Condensed, Arial Narrow, sans-serif"
    fontSize: "min(calc(var(--h) * 0.22), 9vw)"
    fontWeight: 800
    lineHeight: 0.82
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 600
    lineHeight: 1
  count:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 500
    lineHeight: 1
  body:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.3
  label:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.15
spacing:
  pad: "clamp(20px, 3.4vw, 48px)"
  gap: "10px"
  top: "108px"
  foot: "110px"
  camera-gap: "clamp(90px, 13vw, 220px)"
components:
  text-button:
    textColor: "{colors.small-text}"
    typography: "{typography.body}"
    padding: "12px"
  text-button-hover:
    textColor: "{colors.lettering}"
  icon-button:
    textColor: "{colors.small-text}"
    size: "44px"
  icon-button-hover:
    textColor: "{colors.lettering}"
  map-segment:
    textColor: "{colors.small-text}"
    typography: "{typography.label}"
    padding: "12px 10px 22px 0"
  map-segment-current:
    textColor: "{colors.lettering}"
  map-here:
    backgroundColor: "{colors.lettering}"
    height: "5px"
  photo:
    backgroundColor: "{colors.hold}"
    height: "calc(100dvh - 108px - 110px)"
  camera-plate:
    textColor: "{colors.lettering}"
    typography: "{typography.display}"
  viewer:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.lettering}"
    width: "100vw"
    height: "100dvh"
---

# Design System: Eddie Cisneros

## Overview

**Creative North Star: "The Long Wall"**

The site is one long gallery wall walked sideways. Each camera's name is lettered large on the wall where its stretch begins, and its photographs hang after it at one shared height. The owner chose this look on a decision page after rejecting a colour box shelf, a light table and a plain white grid.

Everything that is not a photograph is paint or lettering on the wall: a flat ground, near-black type, one grey for small text. There is no accent colour, no card, no frame, no shadow and no rounded corner. The photographs are the only colour.

One device does the navigating: the map along the bottom is the scrollbar. Its segments, one per camera, are as long as each camera's real stretch of the wall, and a thick bar shows the part in view.

**Key Characteristics:**
- One wall, one row, one shared hanging height.
- Camera names as wall lettering, bottom-aligned with the photographs.
- No accent colour; light and dark grounds only.
- The map is the scrollbar.
- Steps land on whole frames.
- On narrow or portrait screens the wall turns 90 degrees and runs down the page.

## Colors

A painted wall and the lettering on it: warm-neutral greys in light and dark, set as `light-dark()` custom properties (`--ground`, `--ink`, `--muted`, `--line`, `--hold`).

### Neutral
- **Wall** (#e9e8e3 light, #121211 dark): the ground of the page, the viewer and its backdrop.
- **Lettering** (#141414 light, #ecebe6 dark): wall lettering, the name, the current map segment, the "here" bar, focus rings, hover state of every control.
- **Small Text** (#5b5b57 light, #a3a29c dark): photo counts, resting controls, resting map labels, the viewer's count.
- **Map Line** (#807f79 light, #6b6a65 dark): the 1.5px rule on top of each map segment, and nothing else.
- **Hold** (#dcdbd5 light, #1d1d1b dark): a photograph's place on the wall before it loads.

### Named Rules
**The Only Colour Rule.** The photographs are the only colour. No accent, no tint, no coloured state; a control shows hover or "current" by moving from Small Text to Lettering.

**The Lights Rule.** Dark and light are the same wall with the lights off or on. The ground follows the system preference; the "Lights off / Lights on" text button overrides it through `data-theme` on the root and remembers the choice.

## Typography

**Display Font:** Sofia Sans Extra Condensed 800 (fallback Arial Narrow, sans-serif), self-hosted, always uppercase. It is sign lettering, tall and tight, sized from the wall and not from the type scale.
**Body Font:** Sofia Sans variable (fallback system-ui, sans-serif), self-hosted. Everything small is set in it at weight 500.

### Hierarchy
- **Display** (800, 0.22 of wall height capped at 9vw, line-height 0.82, tracking -0.005em, uppercase, no wrapping): camera names, and the name on the about page. On the turned wall it is clamp(3.5rem, 21vw, 11rem). The owner had it reduced from 0.34 of wall height so the first photo shows whole.
- **Title** (600, 1.1875rem, line-height 1): the name, top left.
- **Count** (500, 1.1875rem, line-height 1, Small Text): "17 photographs" under a camera name; 1.0625rem on the turned wall.
- **Body** (500, 1rem, line-height 1.3): text buttons (line-height 1) and the viewer's caption, which uses tabular figures and a weight-700 camera name.
- **Label** (500, 0.9375rem, line-height 1.15, no wrapping): map segments; weight 700 when current.

### Named Rules
**The Sign Painter Rule.** Display type is measured against the wall (`--h`), like lettering painted beside the work. It never appears as a heading inside a block of text.

## Layout

The page is a fixed stage with no page scroll. The wall fills the viewport and scrolls sideways; the top bar (108px) and the map (110px reserved at the foot) sit over it. Wall height is what is left: `--h` = 100dvh minus top minus foot. Every photograph is exactly that tall and as wide as its own aspect ratio makes it.

- **Side padding:** clamp(20px, 3.4vw, 48px), shared by the top bar, the wall, the map and the viewer.
- **Between photographs:** 10px.
- **Between cameras:** clamp(90px, 13vw, 220px).
- **Plate to first photo:** 0.06 of wall height; count sits 0.036 of wall height under the name.
- **End of the wall:** the wall stops at the last photograph, with a "Back to the start" text button beside its bottom edge. No signature (the name is on the about page) and no stretch of empty wall.
- **Short screens** (max-height 560px): top 56px, foot 60px, so the height goes back to the wall.
- **Turned wall** (max-width 760px, or aspect ratio at most 1/1): the page scrolls down. Photographs stack at full width, never taller than the screen above the map (100dvh minus 96px), 10px apart, 96px between cameras. The top bar is 76px and scrolls away. The map becomes a bottom strip on the wall colour that scrolls sideways.

Photographs on the wall load a wall-size copy (up to 1200px tall); the full file loads only in the large view.

## Elevation & Depth

Flat. There are no shadows, no blur and no overlapping surfaces. Depth is the order of three planes: wall, the top bar and map above it, and the viewer, which replaces the wall entirely with the same ground colour.

**Shadow Vocabulary:** none.

### Named Rules
**The Bare Wall Rule.** A photograph hangs with nothing around it: no card, border, shadow, radius or caption. Its edge is the edge of the picture.

## Shapes

Every corner is square (no radius anywhere). The only drawn lines are the 1.5px rule on top of each map segment, the 5px "here" bar, the 2px focus outline (3px offset) and the two chevrons, drawn at 1.75px with square caps. Photographs are never cropped: each keeps its own aspect ratio.

## Components

### Text Button
Plain words that act. Body type in Small Text, no background or border, 12px of padding cancelled by a -12px margin so the target is large and the text still aligns to the grid. Hover turns it Lettering over 0.2s. Used for "Lights off / Lights on", "Back to the start" and "Close".

### Icon Button
Viewer only: previous and next. A 44px square with a 24px chevron, stroke 1.75px, square caps, no fill. Small Text at rest, Lettering on hover.

### Camera Plate
The camera's name in Display type, broken into at most two lines, bottom-aligned with the photographs, with its count underneath. It is a stop on the wall like a photograph is.

### Photograph
A link, full wall height, width from its aspect ratio, Hold colour until the image arrives. Cursor is zoom-in. Focus outline sits 4px outside. Clicking it grows it into the viewer.

### The Map (signature)
The map is the scrollbar. One labelled segment per camera in a row, 8px apart, each with a 1.5px Map Line rule on top and sized by script to its camera's real stretch of the wall. A 5px Lettering bar on the top edge covers the whole line of the camera on show, and slides to the next line when the wall reaches the next camera. The camera in view is Lettering at weight 700 and carries `aria-current`. Click a segment to go to that camera; drag anywhere on the map to walk the wall (grab and grabbing cursors). Keys 1 to 7 do the same jump.

### Viewer
A full-screen dialog on the wall colour. The photograph is centred and contained, never wider than the screen minus side padding. Underneath, one row: camera name (700, Lettering) and "3 / 17" (Small Text, tabular figures) on the left; previous, next and "Close" on the right, 76px tall (64px on the turned wall). Arrow keys and a sideways swipe step one photograph; clicking the photograph or pressing Escape closes it and leaves the wall at that photograph.

### Motion
- **Step:** arrow keys move the wall to the next whole frame (plate, photograph or end) with a smooth scroll; quick presses add up.
- **Drag:** with a mouse the wall can be dragged sideways (grab cursor); on release it settles on the next whole frame in the direction of the drag. A drag never opens a photograph. In the large view, a sideways mouse drag steps to the next or previous photograph, the same as a swipe.
- **Grow:** a clicked photograph grows from its place on the wall into the viewer as a shared view transition, 0.45s on cubic-bezier(0.16, 1, 0.3, 1), with a 0.25s cross-fade of the rest.
- **Colour:** controls change colour over 0.2s.
- **Reduced motion:** view transitions and colour transitions are off and every scroll is instant.

## Do's and Don'ts

### Do:
- **Do** hang every photograph at the full wall height (`--h`) at its own aspect ratio, 10px from the next.
- **Do** start each camera with its name in Sofia Sans Extra Condensed 800 caps at 0.22 of wall height, bottom-aligned with the photographs.
- **Do** keep every control as plain text or a bare 44px chevron that goes from Small Text to Lettering on hover.
- **Do** size each map segment to its camera's real stretch of the wall and keep the 5px bar in step with the scroll.
- **Do** land every step on a whole frame.
- **Do** define any new colour as a `light-dark()` pair so the lights switch keeps working.
- **Do** turn the wall 90 degrees at max-width 760px or aspect ratio 1/1 and keep each frame no taller than the screen above the map.
- **Do** switch transitions off under `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** add an accent colour. The photographs are the only colour.
- **Don't** put a card, border, shadow, rounded corner or caption on a photograph.
- **Don't** crop a photograph to fit a slot; the slot takes the photograph's shape.
- **Don't** lay the photographs out as a thumbnail grid under a text menu, a colour box shelf or a light table. The owner rejected all three.
- **Don't** make the wall lettering larger than 0.22 of wall height; at 0.34 the first photo was cut off.
- **Don't** add a second navigation. Camera is the only navigation and the map is it.
- **Don't** show a native scrollbar beside the map when scripts are running.
- **Don't** write copy the owner did not write: no bio, captions, dates or titles.
