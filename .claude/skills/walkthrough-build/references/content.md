# Content: scans, pictures, words, rights

The museum must be true. An empty place with an honest note is better than a false work.

## What you may use

| Licence | Use it? | You must |
|---|---|---|
| CC0, public domain | yes | credit it all the same |
| CC BY 4.0 | yes | name the author, the licence and a link; say what you changed |
| CC BY-SA | avoid; ask the owner | share your changed file under the same licence |
| Any NC (no commercial use) or ND (no changes) | **no** | |
| "Free download", no licence stated | **no** | |
| The owner's own works | yes | written consent, and the maker's name only as the maker wants it |
| Special permission | only if the owner has it in writing | show it, never hand over the file: `BY_PERMISSION` in `stone:src/stone/world/collection.ts` |

- Read the licence **and the page text**. Some pages say CC BY and then ask for study use only. The text counts. Do not use those without permission.
- Stone's fetch scripts accept only `cc0` and `by`: `stone:scripts/pieces/fetch/search.mjs`, `stone:scripts/pieces/fetch/detail.mjs`,
  `stone:scripts/pieces/fetch/download.mjs`. Keep that guard.
- Check again on the day of release. Pages change. `stone:scripts/pieces/sources.mjs` reads every source page again and writes `stone:src/stone/world/sources.json`.

## Finding open scans

1. Write the list you want first: which regions, periods, techniques and forms tell the story of the craft. Then search.
2. Search the public scan library with `stone:scripts/pieces/fetch/search.mjs`, one query a line. Search for the technique, the place, the alloy or
   material, and the museum's name, in several languages.
3. Then the open collections of museums. Many publish CC0 photographs, and some publish scans. Stone's scripts and test know one library only: see part C of `start.md`.
4. For each candidate write down: link, author, licence, triangles, **size of the pictures**, what the holder states about it.
5. Look at it from all sides. Refuse scans with holes in the face, melted detail or painted-on shine.
6. Leave out ivory, tusk, bone, horn, antler and coral. `stone:src/stone/content/check.ts` blocks them by word. Keep the block for every craft.
7. Be careful with sacred things, human remains and works that may have been looted. Ask the owner.
8. Refuse casts and copies that are shown as originals. Stone removed a relief because it was probably a cast.

Take the largest download. See "Get the largest pictures" in `rendering.md`.

## Scanning the owner's own works

`clay:docs/CONTENT_CAPTURE.md` is a full guide for a phone or camera: 80 to 150 photographs a work, 4000 pixels or more, soft even light, a scale beside it.

**Shiny works are hard.** The camera sees reflections and not the surface.

- Never powder or spray an object without the keeper's consent. For most museum works the answer is no.
- Use crossed polarising filters: one on the light, one on the lens. This takes the shine away.
- Take a second set without filters. It shows how the surface shines, and helps to set roughness by eye.
- Use a cloudy sky or a light tent. Turn the camera round the work, not the work under fixed light.
- Very polished or see-through things may not scan at all. Use a deep photograph (deep zoom) or a modelled form that is clearly named as a model.

`clay:docs/CONTENT_STILL_NEEDED.md` shows how to keep the list of what is missing.

## Labels

- A label carries only what the source states: title, place, date, material, holder. Leave out what is not stated.
- Never guess a date, a maker, a dynasty or a meaning.
- A workshop piece is described by what can be seen until the workshop confirms more: `confirmed: false`.
- Anything we estimate says so in the visitor's words: "about", "our estimate", "size as shown here".
- Prices are the owner's. Until then they are "About" prices and cannot be paid. See `stone:docs/PAYMENTS.md`.
- **Never invent** makers, quotations, reviews, visitor numbers, awards or partners. No sample reviews "for now".
- If a sound, voice or picture was generated, the credits say so. Stone once claimed the opposite by mistake.
- A photograph or film of a maker needs that person's consent.

## Credits

One page lists every scan, texture, sky, sound, font and map, with author, licence and link: `stone:app/credits/page.tsx`. It is built from the data, not typed by hand.
`stone:tests/unit/stone-collection.test.ts` checks that no work goes without. Each work's own panel shows its credit too.

## The map of India

Only the official depiction of the Government of India may be shown.

- Copy `stone:src/stone/world/indiaGeometry.ts` with its outline and its note on the source **unchanged**. Drop only the comment at the very top if it names a folder on somebody's computer.
- Never redraw, simplify, clip or replace it. Making it simpler can cut off territory or drop islands.
- Keep the line that names it as the official depiction: `stone:src/stone/engine/panels.ts`.
- Any other map with India on it, such as a world map in a game, must agree or must show no borders. Stone's game draws coastlines, lakes and rivers only: `stone:scripts/games/map.mjs`.

## Words in three languages

- Interface words: `stone:src/stone/i18n/en.ts`, `stone:src/stone/i18n/hi.ts`, `stone:src/stone/i18n/bn.ts`. A test fails when a key is missing: `stone:tests/unit/stone-ui-i18n.test.ts`.
- Works and tour texts: do as clay does, in `clay:src/museum/i18n/content.ts` and `clay:src/museum/i18n/tourText.ts`. Stone does not, which is a gap.
- A first draft made by a machine is a draft. Say so in the release notes until a native reader has checked it.
- Keep names of works, makers and places as their holders write them.
- Hindi and Bengali letters are taller, and spaced letters break them. Copy the rules in `stone:src/stone/ui/a11y.css`. Look at every panel in each language.
- Write plain English first. Short sentences translate well.

## The home page

Every room and every feature gets a card with a **real picture from the finished museum**. The feature is not finished until the card is there.

1. Add the room to `ROOMS` or the feature to `FEATURES` in `stone:app/page.tsx`.
2. Add its viewpoint to `stone:docs/tools/capture-landing.mjs`.
3. Run the script. It writes the picture and `stone:app/landing/captured.json`.
4. Open the picture. Is it bright, sharp and clearly about that feature?
5. Update the guide page, the help, the side panel, the film or tour, and the credits.

A picture that is missing shows a quiet empty card and gives no error. So check for it: every image named in the page must be in `captured.json`.

## For each new work

The scripts, in order, are in part C of `start.md`.

- [ ] licence read, page text read, link kept
- [ ] largest pictures taken, their size written down
- [ ] true height, right way up, faces the visitor, not inside out
- [ ] label only from the source; estimates marked
- [ ] credit shows in the panel and on the credits page
- [ ] seen in every hour of the day, from near and far
- [ ] in the map, the list, the guide, and, if it is a star, the tour
