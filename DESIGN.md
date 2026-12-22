---
name: Eddie Cisneros
description: A quiet off-white site of plain words and outlined cards, with the photographs scattered loosely on a page of their own.
colors:
  bg: "#f7f6f2"
  ink: "#161614"
  muted: "#62625c"
  line: "#d3d2ca"
  accent: "#3f72a0"
typography:
  intro:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "clamp(2rem, 4.3vw, 3.75rem)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  section:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "clamp(2rem, 3.6vw, 3rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  card-title:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Sofia Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
spacing:
  column: "44rem"
  section-gap: "128px"
  section-gap-phone: "88px"
  card-gap: "16px"
  top-row: "78px"
components:
  top-link:
    textColor: "{colors.muted}"
    typography: "{typography.small}"
  top-link-current:
    textColor: "{colors.ink}"
  card:
    textColor: "{colors.ink}"
    rounded: "12px"
    padding: "22px 24px"
  badge:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "9px"
    padding: "8px 18px 8px 12px"
---

# Design System: Eddie Cisneros

## Overview

Three kinds of page, all light, all in one typeface, all plain files (`site.css`, `site.js`, no build step).

- **Home (`index.html`).** One narrow centred column. A large two-line intro, then Photographs, Websites, Apps and Contact, each a big heading over outlined cards or plain links. The section at about a third of the way down the screen is in focus; the others fade back.
- **Photographs (`photos.html`).** Nothing but the photos, scattered in loose staggered columns on the page colour, each whole at its own shape.
- **App pages (`apps/*.html`).** Icon, name, one bold line, two short paragraphs, the macOS version needed, and a "View on GitHub" badge. Apps in the top row returns to the app list.

Every page has the same centred row along the top: Home and the four section names.

## Colors

One light theme; there is no dark mode. Off-white page (`bg`), near-black text (`ink`), a grey for secondary words (`muted`), a hairline for card borders (`line`). The only colour is the blue focus outline (`accent`), which shows for keyboard users. Colour on the pages comes from the photographs and the app icons.

## Typography

Sofia Sans (variable, self-hosted in `assets/fonts/`) for everything. Size and weight carry the hierarchy: the intro and section headings are large and tight; everything else is 16px or the 13px small size. The first line of the intro (the name) is `muted`, the second is `ink`.

## Layout

- Home: a `44rem` column, sections `128px` apart (`88px` on phones). App cards sit two across from 640px up.
- A fixed strip along the top (`78px`, page colour) holds "Home" and the four section names as one centred group on every page (spaced evenly across on phones). The name of the section in focus, or that the page belongs to, is underlined, not bolded, so the row never shifts.
- Photographs: a four-column grid (two on phones) with wide gaps; each photo's width follows its shape and every few photos are nudged down or to one side, so the page reads as a scatter and not a grid. The camera sections remain in the markup (`tools/add_photos.py` files photos by camera) but their names are hidden.
- App pages: icon beside a `24rem` text column, centred on the screen; stacked on phones.

## Elevation & Depth

Flat. No shadows on the pages; the large photo view is the one layer above the page.

## Shapes

Cards have a 1px border and 12px corners. Photographs are never cropped, rounded or framed.

## Components

### Card
An outlined link: title, one line of description, and either a small web address or an app icon top right. The border darkens on hover.

### Top row
"Home" and the section names in small muted type; ink on hover.

### GitHub badge
A dark rounded badge with the GitHub mark, "View on" over "GitHub", linking to the app's repository.

### Photograph and large view
Under the pointer a photo leans toward it, like a card held in the hand. A click grows it out of its place to fill the screen and it shrinks back on close (View Transitions; instant where the browser lacks them). Arrow keys step, click or Esc closes.

### Motion
- The intro's two lines rise in one after the other, slowly.
- Sections out of focus fade to about a fifth strength.
- Jumps within the home page glide, but only once the page has loaded, so arriving at `index.html#apps` from an app page starts at Apps.
- With reduced motion on: no entrance, no lean, no glide, and the large view opens at once.

## Do's and Don'ts

### Do:
- Keep words few and plain; Eddie's own phrasing where there is any.
- Take app descriptions from each app's README.
- Check pages by opening the files from disk as well as from a server; Eddie previews them that way.
- Keep `<section class="cam" id>` and `<a class="ph">` in `photos.html` as they are, each section closing with `</section>` indented four spaces.

### Don't:
- Add a dark mode, an about page, a collage, a portrait icon, or a fixed list of sections down the left side.
- Show camera names on the photographs page, or Eddie's name over the photographs.
- Show concert photos, or photo 001.
- Invent biography, dates, captions or clients.
- Leave a signature element of a reference site in place.
