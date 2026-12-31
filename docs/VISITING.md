<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/users.svg" width="32" align="top" alt="">&nbsp; The visitor's side

Code: `src/stone/ui`. The page is a thin layer of HTML over one canvas. Components never touch three.js; they call
`session.ts`, and share state with the renderer through `src/stone/engine/state.ts`.

## Controls

| To | Mouse and keyboard | Touch |
|---|---|---|
| Look | Drag, or `←` `→` and `PgUp` `PgDn`. The pointer is free. `V`, or the mouse in the bar at the top, holds it for mouse look; `V` or `Esc` lets it go | Drag |
| Walk there by oneself | Click the floor: a ripple marks the place and one walks round whatever is in the way. A movement key, a drag or `Esc` stops it | Tap the floor |
| Walk, run | `W` `A` `S` `D`, with `Shift` to run | Ring at the lower left; at its edge one runs |
| Look closer without moving | Wheel, or pinch on a trackpad; a step ends it | Pinch |
| Jump, climb | `Space`; keep walking at a ledge up to about 2.4 m and the hands pull one up | *Jump* |
| Swim | Walk or jump into the moat or the stepwell's pool. `Space` rises, `C` dives, or look down and swim | Ring and *Jump* |
| Open a work, demonstration, game or desk | Click it: one walks up and it opens; a second click opens it at once. `Enter` or `E` for what the pointer is on, or else what is in front | Tap it, or its name |
| Climb to the rim, go down | On foot by the stairs of the Upper Walk, or `E` by the door in the south-east of the Ambulatory, which takes one there at once | Button |
| Turn an open work | Drag, or arrow keys | Drag |
| More light on an open work | Slider *More light* | Slider |
| A lamp of one's own on an open work | `F`; then pointer, `Shift` + arrows, or the sliders | Buttons |
| Nearer, further | Wheel, or `+` `−` | Pinch, or buttons |
| Next work, look closely, step back | `N`, `C`, `Esc` | Buttons |
| Time of day | Drag the sun on its curve, or `1` `2` `3` for day, evening and night. *Now* goes back to one's own clock | Buttons |
| Weather | *Clear*, *Rain* or *Storm*, beside the time of day | Buttons |
| See the place from above | `U`; then drag or arrow keys; `U` or `Esc` sets one down | *The museum* |
| Guided tour | `Space` pauses, `[` `]` go to the stop before or after | Buttons |
| Plan, works, things to do, passport, guest book, help | `M` `L` `T` `K` `G` `H` | *The museum*, the panel opened from the bar at the top; the map and help also have buttons there |
| Leave any of them | `Esc`; the keys then belong to the museum again | *Close* |
| Photograph: the view is held still and its light traced from where you stand (not on *Low* picture quality, where the view is saved as it is) | `P`; `[` `]` go through the framed views, `R` is *Live light* | Bar at the top |

A gamepad works too: left stick walks, right stick looks, A opens, B goes back, X jumps. `Shift` `S` opens the tools of a signed-in
curator. What each of these was in the museums of cloth and clay, and what changed here, is in [ERGONOMICS.md](ERGONOMICS.md).

## The body

`src/stone/world/body.ts` is the visitor's weight, legs, hands and lungs; `src/stone/world/collide.ts` is what it can touch, read from
`public/world/touch.bin`. Neither knows about the page, so `scripts/world/roam.mjs` plays with the same code: thousands of random
walks that must never get stuck, fall out of the world or be unable to leave the water. Run it after any change to the building:

    npx tsx scripts/world/collide.mjs && npx tsx scripts/world/roam.mjs 280

`node scripts/look/play.mjs` plays a running build with a real mouse and keys. A fall of more than about fourteen metres ends in
the dark and then on one's feet. Water is `src/stone/engine/water.ts`.

## The sun

The museum opens at the visitor's own time (`opening: 'local'`; the studio can fix another). `src/stone/sky/sun.ts` works out how high the
sun really stands from their clock and place, and blends the three traced lights to match. The place is their time zone's chief
city (`place.ts`), or, if they press *Use my position*, their own position to a tenth of a degree, kept on the device. No address is looked up.
The *height* is real. The *direction* is not: bounced light is traced for fixed suns, so shadows do not wheel round during the day,
and the low sun comes from the west in the morning too.

At night a large moon stands over the mountain, nine degrees wide, and crickets sing wherever the sky is open. Rain and storm are chosen by hand at any
hour. The storm brings gusts, puddles, lightning and thunder, never two flashes within eight seconds; with reduced motion no bolt is drawn.

## While rooms are on their way

Rooms come ahead of the visitor, those that will be seen soonest first. Whoever is quicker than the line is stopped where the picture is still whole, and a bar names
the room and how far it is. After a jump the eyes stay shut for a second or two at most. After twenty seconds of silence the bar says that the line is gone; the museum goes on asking.
If a sculpture cannot be downloaded, a line at the top says so for as long as its stand is empty.
What is fetched when is in [MUSEUM.md](MUSEUM.md#light-and-graphics).

## Links

- `/gallery#object=<id>` opens a work, `/gallery#zone=<id>` stands in a room. QR labels use these.
- `/gallery?at=x,z,yaw,pitch&hour=gold` stands on a spot. *The museum* writes one.
- `/gallery#do=<station>` stands before a demonstration, a game or the market desk: `making-quarry`, `game-carve`, `market-desk` and so on (`STATIONS` in `src/stone/world/plan.ts`).
- `?sky=rain` or `?sky=storm` opens the museum in that weather.
- `?lang=hi`, or the short name of any language that is shown, opens the museum and every page in that language.

## Things to do

Stations are listed in `plan.ts`. Near one, a label offers it. `StationPanel.tsx` loads `src/stone/making`, `games` or
`market` only then, and a fault in one of them leaves the museum standing. A demonstration keeps playing beside its
panel; a game or the market covers the view, and the museum rests until it is closed.

Finishing calls `stamp(id)` in `ui/passport.ts`. The passport is kept in `localStorage`; a new seal is counted for the
studio without saying whose it is.

## Guest book, kept works, cards

Writing needs an account; reading and keeping works do not. A line from a visitor stays hidden until an admin
has read it in `/admin`. Lines by staff appear at once.
Kept works live on the device, join the account at sign-in and leave the device at sign-out. A card carries the credit
its licence asks for.

## Languages

`src/stone/i18n/languages.ts` is the one list: English and the twenty-two languages of the Eighth Schedule. Everything
reads it, the studio too. A visitor meets only those with `shown: true`, and none is shown before all its words are there.

The English is in `en.ts`, `core.ts` (rooms and places), `more/` (games, demonstrations, bazaar, pages, the walls) and
`app/landing/words.ts`; the labels and the film are where the works and the stops are. Each other language lies in
`words/<language>.json` and `app/landing/home/<language>.json`. Hindi and Bengali were first and have most of theirs in
`hi.ts`, `bn.ts`, `works.hi.ts` and `works.bn.ts`; what `words/` has for them wins.

`node scripts/words/take-in.mjs <language> --show` takes in what the translators wrote. It writes nothing if a text has a
fault, and shows nothing if one is missing. `made-from/<language>.json` keeps the English each text was made from:
change an English text, and `tests/unit/stone-words.test.ts` names it in every language until it is translated again.
The same test finds words typed straight into a page (`node scripts/words/loose.mjs` lists them).

**All translations are drafts made by a machine, and the museum says so. A native reader who knows sculpture must
check them, names and technical terms first**; then `draft` in the list becomes false. A label or a line of the film that
a curator changes is shown as written until its translation is added; words for one language can be set in Sutradhar. Credits stay as their sources wrote them. The
curators' studio is in English.
The letters are served from here and fetched only when a page uses them. Reading aloud uses the device's own voice for
the language; without one the lines are only shown.

## Other visitors and led tours

Off, and not mentioned anywhere, until the first two are set; led tours need the third as well:

| Variable | What |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The Realtime service that passes the messages on. Nothing is stored there |
| `LIVE_TOKEN_SECRET` | At least 32 characters; lets curators sign as a docent. Without it there is company but no tour |

Others appear as small lights: a position, and nothing about the person. Anyone can switch it off under *The museum*, *Other visitors*. A
curator who is signed in finds *Lead a tour* there. This has been tried between tabs and with a stand-in for the
service, not yet against the real one.

## In a headset

The button appears where the browser offers a headset. See [src/stone/xr/README.md](../src/stone/xr/README.md).

## Switches for tests and measuring

| Switch | Effect |
|---|---|
| `autostart` | Skips the entry screen |
| `noarrival` | Skips the flight in; starts at the mouth of the cleft |
| `quality=low\|medium\|high` | Fixes the tier and the resolution |
| `nolive`, `noanalytics` | No other visitors; no visit counts |
| `live=tabs` | Development only: visitors in two tabs of one browser meet, without a live service |
| `shots` | Hides everything but the picture |

`window.__museum` holds `gl`, `store`, `teleport(x, z, yaw, pitch)` and `engine`. `store.getState().phase` is `entered`
once the visitor is inside, as the `walkthrough-performance` scripts expect; the page's own phase is `stage`.

`npx tsx docs/tools/capture-landing.mjs http://localhost:3100` photographs the museum again for the landing page. Run it
after any change to the look of the rooms.

## Access

- Every work and room can be reached and read from *Works*, *Plan* and *To do*, which are native dialogs.
- `/guide` carries the same content without 3D, and is what the page offers when WebGL 2 is missing.
- With reduced motion (the system's setting, or *Help and settings*) the arrival is skipped, the film is a series of still views,
  and walking does not sway.
- The film has captions, can be paused, and can be read aloud by the device. So can the guided tour; with reduced motion it goes from stop to stop by a cut instead of a walk.
- Choices are kept in `localStorage` on the device and are not sent anywhere. Kept works are, once a visitor signs in.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
