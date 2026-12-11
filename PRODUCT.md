# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who come to see Eddie Cisneros's photographs: friends, the people in the portraits, and anyone who follows a link to eddiecisneros.com. They come to look. Nothing else is asked of them (confirmed: "Just look").

## Product Purpose

A personal photography site for Eddie Cisneros, a photographer in Los Angeles. It shows the photographs, grouped by the camera each was taken with, the same way Eddie groups them in Flickr albums. Success is that the photos are easy to see large and easy to browse by camera.

## Positioning

The work is organized by camera, not by subject or date: ten cameras from a Nikon P90 point-and-shoot through iPhone, Polaroid, film and a Canon 5D Mark III to the Fujifilm X100V and X100VI and a Canon PowerShot A1300. The collection reads as one person's eye moving through different tools over about fifteen years.

## Operating Context

Static HTML, CSS and JavaScript in the GitHub repo htmlel/eddie-photo, served by GitHub Pages at www.eddiecisneros.com. No build step, no server, no admin tools on the public page. Flickr (flickr.com/photos/eddiecisneros/albums) is the source of truth for which photo belongs to which camera.

## Capabilities and Constraints

- Camera groups, in Eddie's chosen order: newest camera first by the year it came out, then the three with no single year. Fujifilm X100VI (2), Fujifilm X100V (16), Ricoh GR II (6), Canon 5D Mark III (16; one more, the canyon portrait 001, is hidden for now at Eddie's request), Canon A1300 (1; a PowerShot A1300, lettered short like the 60D and P90), Canon 60D (12), Nikon P90 (12), iPhone (34), Film (7), Polaroid (2). 108 photos. The seven oldest groups match Eddie's Flickr album names; the Fujifilm and A1300 groups were sorted by the camera named in each file's metadata.
- No concert photos anywhere on the site. This removes the two Flickr shoot albums (TiRon & Ayomari, Flashbang Grenada) and five loose stage shots.
- No book, no page-flip, no on-page editing or publishing tools.
- The photos carry no camera metadata and no titles or captions; the camera grouping lives in the folder each photo sits in and in `index.html`.
- Photos are mixed orientation: mostly 3:2 landscape, plus 3:4 and tall phone frames, squares, and scanned instant prints with their own borders.
- An about page (`about.html`) shows a portrait of Eddie, his name, and his own words: he lives in Los Angeles and likes street photography, portraits and sometimes landscapes. It lists his email and Instagram (@seylum). Nothing else is claimed.

## Brand Commitments

- Name on the site: Eddie Cisneros.
- Binding reference from Eddie: the portfolio sites in themframes.com's "11 Incredible Photography Websites" list. The traits it names: the images are the main event, full-bleed, simple and clutter-free, mixed vertical and horizontal images, light and dark mode.

## Evidence on Hand

- 108 photographs in `images/photos/<camera>/`, listed in `index.html`.
- `images/favicon-64x64.png`, and a portrait of Eddie at `images/about/eddie-cisneros.jpg`.
- No bio, captions, dates, client list or press. Do not invent any.

## Product Principles

1. The photograph is the page. Chrome stays out of its way.
2. Camera is the only navigation.
3. Nothing is claimed that Eddie did not write.
4. It must keep working as plain files on GitHub Pages.
