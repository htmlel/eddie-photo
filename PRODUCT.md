# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who follow a link to eddiecisneros.com: friends, the people in the portraits, and anyone curious what Eddie makes. They come to look and to click through to his things. Nothing else is asked of them.

## Product Purpose

A personal site for Eddie Cisneros, a photographer and developer in Los Angeles. In his words: "a unique site that lets people see what kind of things i do and reflects who i am". One short home page links to his photographs, his websites and his Mac apps; the photographs have their own page and each app has a small page of its own. Success is that a visitor can tell in a few seconds what he does and reach any of it in one click.

## Positioning

Minimal: few words, plain links, nothing that reads as a sales page. The photographs are still filed by camera behind the scenes (the camera names are not shown on the page): ten cameras from a Nikon P90 point-and-shoot through iPhone, Polaroid, film and a Canon 5D Mark III to the Fujifilm X100V and X100VI and a Canon PowerShot A1300. The collection reads as one person's eye moving through different tools over about fifteen years.

## Operating Context

Static HTML, CSS and JavaScript in the GitHub repo htmlel/eddie-photo, served by GitHub Pages at www.eddiecisneros.com. No build step, no server, no admin tools on the public page. Flickr (flickr.com/photos/eddiecisneros/albums) is the source of truth for which photo belongs to which camera.

## Capabilities and Constraints

- Camera groups, in Eddie's chosen order: newest camera first by the year it came out, then the three with no single year. Fujifilm X100VI (2), Fujifilm X100V (16), Ricoh GR II (6), Canon 5D Mark III (16; one more, the canyon portrait 001, is hidden for now at Eddie's request), Canon A1300 (1; a PowerShot A1300, lettered short like the 60D and P90), Canon 60D (12), Nikon P90 (12), iPhone (34), Film (7), Polaroid (2). 108 photos. The seven oldest groups match Eddie's Flickr album names; the Fujifilm and A1300 groups were sorted by the camera named in each file's metadata.
- No concert photos anywhere on the site. This removes the two Flickr shoot albums (TiRon & Ayomari, Flashbang Grenada) and five loose stage shots.
- No book, no page-flip, no photo-editor interface, no dark mode, no about page (the one-line intro says it all), no collage of photos on the home page, no portrait of Eddie as a button or icon.
- Home page sections: Photographs, Websites (Greedy at howgreedy.com, Asciilloscope at asciilloscope.com), Apps (alphabetical: Away, GRAIIN Lab, Lookout, Net Watch, PlayKey, Sift, Sill, Tell, Tuck, Upkeep, USB-Live2; each with a page in `apps/` written from that app's README and a link to its public GitHub repo), Contact (email, Instagram, GitHub).
- `PlaydateGames` and `ClaudeCodeMobile` are private repos: ask Eddie before mentioning them.
- The photos carry no camera metadata and no titles or captions; the camera grouping lives in the folder each photo sits in and in `photos.html`.
- Photos are mixed orientation: mostly 3:2 landscape, plus 3:4 and tall phone frames, squares, and scanned instant prints with their own borders.

## Brand Commitments

- Name on the site: Eddie Cisneros.
- References Eddie sent, as directions and not to be copied: charanravi.com (the home page, but in a light mode), gregorcollienne.com (the photographs), oxygenie.netlify.app (the app pages). He removed a fixed list on the left of the home page because it copied the first of these.
- The intro reads "Eddie Cisneros. Photographer and developer based in Los Angeles." He found longer versions too much and anything salesy tacky.

## Evidence on Hand

- 108 photographs in `images/photos/<camera>/`, listed in `photos.html`.
- App icons in `images/home/`, each app's README in its repo at github.com/htmlel.
- A portrait of Eddie at `images/about/eddie-cisneros.jpg` (not used on the site). The tab icon is `images/favicon.png`: "EC" in the site's font, dark on the page colour with a dark outline (it replaced a pixel camera Eddie no longer wanted).
- No bio, captions, dates, client list or press. Do not invent any.

## Product Principles

1. Say little. The work is one click away.
2. On the photographs page, the photograph is the page.
3. Nothing is claimed that Eddie did not write.
4. It must keep working as plain files on GitHub Pages.
