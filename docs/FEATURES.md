<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/layers.svg" width="32" align="top" alt="">&nbsp; What the three museums do

Every visitor or curator feature named in the README and `docs/MUSEUM.md` of the textile museum (**T**, `virtual-walkthrough`) and the clay pavilion (**C**, `virtual-walkthrough-clay`), and where this one stands. *New* means it came with the second phase, together with the Workshop and the Bazaar; since then the older two have taken over some of it, and the column *In* says so.

| Area | Feature | In | Here | How, or why not |
|---|---|---|---|---|
| Walking and looking | Walk with keys, mouse, touch; click to walk | T C | Yes | `src/stone/engine/visitor.ts` |
| Walking and looking | Mouse-look | T C | Yes, without the crosshair | `V`, or the mouse on the toolbar. By default the pointer is the visitor's own and a drag looks round; `docs/ERGONOMICS.md` |
| Walking and looking | A mark and a ripple where one clicks, and a way found round obstacles | T C | *New* | `src/stone/engine/walkto.ts`, `src/stone/engine/router.ts`, `src/stone/world/way.ts` |
| Walking and looking | Gamepad; pinch and wheel to look closer while walking | – | *New* | `src/stone/engine/pad.ts` |
| Walking and looking | Minimap always on screen | T C | Yes | Bottom left, as the whole plan or as a round map that turns with the visitor, with rooms, works, things to do, pools and the way one faces. It also opens over the screen, and can be hidden |
| Walking and looking | Travel from the map | T C | Yes | *Plan*, *Works*, *To do* |
| Walking and looking | Guided tour with captions | T C | Yes, on foot | 35 stops, one or more in every room. One is led there, may pause, go back or on, and hear each stop read by the device; a step of one's own pauses it. `src/stone/tour`. The film is still there as well |
| Walking and looking | Weight: run, jump, climb, fall, wade, swim, dive | – | *New* | Anywhere a body can go, the mountain outside too. A robot walks it for hours to prove nobody gets stuck |
| Light and picture | Water that answers the visitor | – | *New* | Ripples, splashes, bubbles, wet footprints, light gathered on the bed, and the view from under the surface |
| Walking and looking | Arrival flight | T C | Yes | Left out with reduced motion |
| Walking and looking | Rides to high and low places | C | Yes, another way | *Seen from above*, `U`: one is lifted over the tower or the pool, turns it by hand, and is set down where one stood (`src/stone/aloft`). The Rim is climbed by a stair (`E`) and the Descent is walked |
| Walking and looking | Named moments to replay | C | Yes | Seven, in the passport: `src/stone/world/moments.ts` |
| Walking and looking | Room signs | T C | *New* | Boards of stone beside the doorways, carved with the rooms. The name of a room also shows as one comes in |
| Walking and looking | Seats | T C | Not yet | Benches stand in the rooms, but nobody can sit down on them |
| Light and picture | Time of day | T C, five | Yes, any minute | Drag the sun along today's curve. Bounced light is traced for three lights and blended between them |
| Light and picture | Sun by the visitor's own clock and place | C | Yes | Real height above their own horizon; the direction is fixed. The place is the time zone's chief city, or with permission one's own, kept on the device. [VISITING.md](VISITING.md) |
| Light and picture | Rain | C | Yes | A clouded sky, streaks, wet stone, rings on the water and the sound of it, at any hour. It falls only where no roof is above. The stored light is still that of a dry day, dimmed |
| Light and picture | Storm: gusts, puddles, lightning and recorded thunder | – | *New* | *Storm* beside *Rain* in the sky menu, or `?sky=storm` |
| Light and picture | A night with a large moon and crickets | – | *New* | Nine degrees wide, where the shadows say it stands: `src/stone/engine/moon.ts`, `src/stone/sound/crickets.ts` |
| Light and picture | A lamp to carry | | *New* | Lights the way and brings out the carving |
| Light and picture | Lamps lit at dusk | C | Yes | Oil lamps round the tower and in the niches |
| Light and picture | Path-traced photographs | T C | Yes | `P`; not on the lightest picture setting |
| Light and picture | Framed views and photo mode | C | Yes | Eighteen views in their own light (`src/stone/world/frames.ts`; `[` and `]` in photo mode), with the visitor's own light given back afterwards; the museum's name in the corner of the picture; and a card of the view |
| Light and picture | Live path tracing while one holds still | T C | Yes | *Live light*, `R` in photo mode: the picture clears by itself whenever one stands still and moves again at once. Not on the lightest picture setting |
| Light and picture | Room-by-room light probes | T C, experimental | Yes, always | Part of the stored light |
| Light and picture | WebGPU | T C, experimental | No | The renderer is written for WebGL 2, which every visitor's browser has |
| Light and picture | Quality chosen for the device | T C, four | Yes | Auto, Low, Medium, High and Ultra at the top right. In Auto the resolution also follows the frame rate |
| Walking and looking | Family trail | T C | Yes | *Find the animals*: eight works, a clue each, a picture at the end (`src/stone/trail`). By works' ids; no medallions on the walls |
| Light and picture | A film on a theatre screen, projected kiln film | T C | No | There is no theatre. The six demonstrations show the craft in the room instead |
| Works | Open, turn and zoom a work | T C | Yes, 186 of them | Fifteen by the workshop, 171 scans shared by museums and scanners. In the full light of its own room, with more light or a lamp of one's own for those who want it |
| Works | Deep zoom | T C | Yes, into the stone itself | *Look closely* on an opened work, or `C`: up to sixteen times nearer, with a measure in the work's own centimetres where its true size is known. It draws the whole scan, not a photograph. `src/stone/closer` |
| Works | 3D scan import | T C | Yes | The studio, *Capture tools* and *Museum* |
| Works | Automatic picture frames, hanging cloth, wall panels | T C | Cloth only | Dyed cotton under the Bazaar's ceiling. No picture frames or panels: the works are sculpture |
| Works | The 21 clay traditions, silent until confirmed | C | The rule, yes | Works the workshop has not confirmed say so, and doubtful ones are held back |
| Works | Maker pages | T C | Yes, empty | `/makers/<id>` shows a maker once the workshop has written one. None has been invented |
| Works | Shop and reading room | T C | *New*, as the Bazaar | Listings, basket, enquiry and commission. Payment is built and off: [PAYMENTS.md](PAYMENTS.md) |
| Taking part | Print studio, Visitors' Wall | T | No | It belongs to cloth. Here one carves, mends and designs an inlay, and saves the picture |
| Taking part | Potter's wheel | C, taken down | No | The turned vessel is shown on a lathe |
| Taking part | Craft demonstrations | – | *New* | Six in the Workshop, with steps |
| Taking part | Games | – | *New* | Carve, The Mason's Eye, Mend, The Inlay Table, Where in the World |
| Walking and looking | Masons' marks to find | – | *New* | Twelve, with clues in the passport; two have to be swum to |
| Light and picture | Moving cloth | – | *New* | Dyed cotton under the Bazaar's ceiling, lifting as people pass |
| Light and picture | Birds and fish | – | *New* | Pigeons that go up when walked at, flocks by day, fish in the pool |
| Taking part | Passport | C | *New* | 33 seals for rooms and things done, and a picture to keep. Stays on the device |
| Taking part | Guest book, comments | T C | *New* | On works too. Every visitor's line waits until an admin has read it; only lines by staff appear at once |
| Taking part | Favourites | T C | *New* | On the device; with an account, on every device |
| Taking part | Sharing | T C | *New* | A card with the picture, the name and the scan's credit; links to a work, a room, a spot or a thing to do |
| Taking part | English and the twenty-two languages of the Eighth Schedule | T C | *New* | Everything a visitor reads: rooms, labels, tour, demonstrations, games, Bazaar, pages, map and the slab in a headset; right to left where a language runs so, with letters of its own for every script. Machine drafts, a native reader must check them. `src/stone/i18n/languages.ts` |
| Together, and in a headset | Presence | T C | *New* | Other visitors are small lights, without names or faces. Hidden until a live service is set |
| Together, and in a headset | Tours led by a docent | T C | *New* | Follow, chat, raise a hand. The docent's messages are signed |
| Together, and in a headset | VR | T C | *New* | Tried in an emulator only. [xr/README.md](../src/stone/xr/README.md) |
| Together, and in a headset | AR, a work in one's own room | T C | Yes | From the panel of an opened work, on phones that can: `src/stone/xr/ar.ts`. Not yet tried by hand on a phone |
| Taking part | Sounds in words | C | Yes | Off until asked for in Help or the side panel (`src/stone/sound/captions.ts`) |
| Together, and in a headset | Staff tools inside the museum | T C | Yes | For signed-in curators, `Shift S`: a link to this view, the work in front in the studio, its place, and the labels that lack something. Works are moved in the studio, which shows the museum beside the form |
| Pages and running it | Landing page, `/credits` | T C | Yes | |
| Pages and running it | Printable guide | T C | Yes | In every language of the museum |
| Pages and running it | QR labels | T C | Yes | `/qr/object/<id>`, `/qr/zone/<id>` |
| Pages and running it | Several exhibitions, history, trash, activity log, users | T C | Yes | `/admin`. With two or more published, the side panel lists them |
| Pages and running it | Sutradhar, one office for the curators of every museum | T C | Yes | `/sutradhar` on each site, for staff. With nothing set there the museum is as it was made. [BACKEND.md](BACKEND.md#sutradhar-the-common-office) |
| Pages and running it | Rooms that come ahead of the visitor | – | *New* | In three steps, those that will be seen soonest first: `src/stone/engine/ahead.ts` |
| Pages and running it | Attention maps, film funnel, CSV | T C | Yes | `/admin`; visit counts carry no name |
| Pages and running it | Error reports, optional Sentry | T C | Yes | Lost graphics, failed loading and broken panels; not every script error |
| Pages and running it | Works without its server | T C, `?static` | Yes, by itself | The built-in collection is shown; guest book and accounts hide |
| Pages and running it | Offline copy (service worker) | T C | In part | `public/sw.js` keeps pages, rooms and sounds; in Safari and on iPhone and iPad the rooms are left to the browser's own store. The sculptures are not kept, so without a connection the museum is not complete. Opening it offline has not been tested |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
