<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/map.svg" width="32" align="top" alt="">&nbsp; Museum guide

How the carved mountain is laid out and how to change it: the rooms, the works, the light, the demonstrations and
games, the Bazaar, sound, live visitors and headsets. Curators change works, labels, the film and the opening hour in the
studio (`/admin`); this guide is for the code and for what the app is built with. How the stone and the light are made
is in [DESIGN.md](DESIGN.md), and the visitor's side in full in [VISITING.md](VISITING.md).

| Section | What it covers |
|---|---|
| [Controls and URL parameters](#controls-and-url-parameters) | mouse, keys, touch, gamepad, links and switches |
| [Pages outside the 3D view](#pages-outside-the-3d-view) | landing, guide, credits, QR labels, the Bazaar's pages |
| [The building](#the-building) | the twenty-one places, coordinates and dimensions |
| [The works](#the-works) | the collection, its three gatherings, licences, adding one |
| [Project structure](#project-structure) | where each part lives |
| [Light and graphics](#light-and-graphics) | the hours, moon, rain and storm, picture quality, what is downloaded when |
| [Demonstrations, games and the passport](#demonstrations-games-and-the-passport) | the twelve things to do, masons' marks, moments, the film |
| [The Bazaar](#the-bazaar) | listings, enquiries, commissions |
| [Map and side panel](#map-and-side-panel) | the plan, and everything the museum offers |
| [Sound](#sound) | where the sounds come from, the size of each room |
| [Other visitors, led tours, VR and AR](#other-visitors-led-tours-vr-and-ar) | the social and immersive layer |
| [Validation scripts](#validation-scripts) | robots, pictures and measurements |
| [Design assumptions](#design-assumptions) | what was decided, and what is not claimed |

## Controls and URL parameters

| Input | Action |
|---|---|
| Drag, **← →** | look round; the pointer is free |
| **V** | mouse look, with a mouse only: the pointer is held until **V** or **Esc** |
| Click or tap the floor | walk there, round whatever stands in the way; a ring shows under the pointer and a ripple marks the goal |
| **W A S D** | walk; with **Shift** run |
| Wheel or pinch | look closer without moving, up to 2.5 times |
| **Space** | jump, climb, rise in water |
| **C** | dive |
| Click a work, a demonstration, a game or a desk | walk up and open it; a second click opens it at once |
| **E**, **Enter** | open what the pointer is on, or what is near and in front; `E` also takes the stair to the Rim |
| **F** | the lamp |
| **1 2 3** | day, evening, night |
| **M**, **Shift M** | the map in the corner; the full plan |
| **U** | seen from above; **U** or **Esc** sets one down again |
| **L T K G H** | works, things to do, passport, guest book, help |
| **P** | photograph; in it **[ ]** go through the framed views and **R** is *Live light* |
| **Space**, **[ ]** | on the guided tour: pause, the stop before or after |
| **+ −**, arrows, **N**, **C**, **Esc** | with a work open: nearer or further, turn, next work, look closely, step back |
| **Shift S** | for signed-in curators: the tools of the staff |

A gamepad walks and looks with its sticks; A opens, B goes back, X jumps. The full table, with touch, is in
[VISITING.md](VISITING.md#controls), and the reasons in [ERGONOMICS.md](ERGONOMICS.md).

| Link or switch | Effect |
|---|---|
| `/gallery#object=<id>` | opens a work; `#piece=<id>` and `?piece=<id>` do the same |
| `/gallery#zone=<id>` | stands in a room; `?room=<id>` does the same |
| `/gallery#do=<station>` | stands before a demonstration, a game or the Bazaar's desk |
| `?at=x,z,yaw,pitch` | stands on a spot; *Copy a link to this spot* in the side panel writes one |
| `?hour=day`, `gold` or `night` | fixes the light |
| `?sky=rain` or `storm` | opens in the rain or in the storm |
| `?lang=hi`, `ta`, `ur` ... | opens the museum, `/guide`, `/credits` or the Bazaar in that language; the codes are in `src/stone/i18n/languages.ts` |
| `?autostart` | skips the entry screen; with `&tour` the film plays, with `&guided` the tour on foot begins (`&guided=5` at its fifth stop) |
| `?noarrival` | with `autostart`, skips the flight in |
| `?quality=low`, `medium` or `high` | fixes the picture quality and the resolution |
| `?nolive`, `?noanalytics` | no other visitors; no visit counts |
| `?shots` | hides everything but the picture |
| `?review`, `?preview=<token>` | for Sutradhar only: the museum in its window, and drafts for whoever holds a signed link ([BACKEND.md](BACKEND.md#sutradhar-the-common-office)) |

`readLink()` in `src/stone/ui/session.ts` reads the links, `src/stone/ui/StoneApp.tsx` the switches.

## Pages outside the 3D view

| Page | What |
|---|---|
| `/` | landing page, with real pictures of the rooms from `public/brand/landing` |
| `/guide` | every room and work as a page to read, search or print, in every language of the museum |
| `/gallery/<slug>`, `/e/<slug>` | another published exhibition in the same building |
| `/qr/object/<id>`, `/qr/zone/<id>` | printable labels that open a work or a room |
| `/credits` | every scan, texture, sky, sound and survey with its author and licence |
| `/makers/<id>` | a maker's page, once the workshop has written one; none has been invented |
| `/bazaar`, `/bazaar/<id>`, `/bazaar/basket`, `/bazaar/commission` | the Bazaar without 3D |
| `/bazaar/pay/<token>` | a bill, for whoever holds its link |
| `/privacy` | what is kept about a visit, an account and an enquiry |
| `/admin` | the curators' studio |
| `/sutradhar` | the common office of all the museums, for staff |

## The building

Everything comes from `src/stone/world/plan.ts`: one unit is one metre, north is −z, and visitors come in from the south. The
names are in `ZONES`, the stands in `SLOTS`, the things to do in `STATIONS`.

[![Long section A–A of the museum as it stands, looking west: the Cleft goes down to the court, where the tower stands 34.7 metres to its gilded tip; then the Hall of Pillars under its dome, the Descent with its water 14.2 metres below the floor, and the great fall behind it](architecture/section-long-live.png)](architecture/section-long-live.png)

The side view as built, from south to north. The floor plan, the other side views and the visitor's map are in [DRAWINGS.md](DRAWINGS.md).

| Id | Place | Size and character | Works |
|---|---|---|---:|
| `cleft` | The Cleft | a winding canyon, from z 134 to 47 | · |
| `court` | Court of the Monolith | a star of sixteen points, 84 m from point to point, walls 36 m; a tower 34.7 m high to the tip of its gilded finial, in a moat of the same shape | 8 |
| `sanctum` | The Sanctum | a cell inside the tower, with one flame and one figure | 1 |
| `ring` | The Ambulatory | a gallery 6 m wide and 6.4 m high all round the court, 292 m along its middle; fourteen doors to the court, five to the rooms, four turning stairs, dim, with an oil bowl in a niche every half turn and slits to the court (as in the two that climb on to the terrace, which have no slits: ten metres of rock lie between) | 17 |
| `upper` | The Upper Walk | the same circle at 8.2 m, open to the court through bays and fourteen balconies, nine stands along its outer wall, a bridge on two slender piers to a terrace on the tower; two stairs on to the Rim | 9 |
| `hall` | Hall of Pillars | a drum 54 m across and 11 m high, sixty-four pillars in rings of 12, 20 and 32 under a corbelled dome that rises to 17.6 m, eight light wells, eight pierced screens | 31 |
| `dawn` | Court of the Morning | a moon-shaped garden court east of the hall, open to the sky, with a crescent of water and trees | 6 |
| `moon` | Court of the Moon | its twin to the west | 4 |
| `nave` | The Nave | 56 m long, ribbed vault, west window | 17 |
| `marble` | The White Gallery | a crescent of white marble, 13 m wide, that bends round the court and ends in a rotunda under a dome | 31 |
| `workshop` | The Workshop | a quarry inside the mountain, 36 × 16 m and more, turned to the tower: benches of uncut rock, ceilings at many heights, a shaft of light over each of the six demonstrations | 6 |
| `bazaar` | The Bazaar | a market street, 36 × 16 m and more, turned to the tower: pillars and arches, a dome over its crossing, dyed cloth between them, the workshop's own pieces | 15 again |
| `stepwell` | The Descent | a star of sixteen points, 60 m from point to point, five tiers of 3 m with 114 crossing stairs, flat against their walls and open towards the water, each pair a stepped pyramid, down to a pool 5.8 m deep; a terrace and a cloister of 82 m across round it, the great fall, a way behind it, and a stair to a ledge from which one can dive | 24 |
| `cells` | The Nine Cells | nine small rooms for one work each, cut into the cloister's west and north-west wall | 9 |
| `frieze` | The Gallery of Reliefs | a crescent 12 m wide and 8.6 m high round the well, nine flat bays a side, sixteen great panels carved after works of the collection | 5 |
| `ante` | The Dark Room | eight sides, 10 m across, almost no light, so that the eye opens before the Colossus | · |
| `colossus` | Court of the Colossus | 34 × 28 m under the sky, blind arcades and a channel of water; a Buddha 15 m high, after a Gandharan figure in the collection, in a niche of 19 m | · |
| `star` | The Star Chamber | 24 m across, small points of gold on a stone dome of eleven courses, ring within ring, 12.6 m high, a midday beam on the sun god | 9 |
| `quarry` | The Quarry | an open wedge between the Nave and the Workshop, blocks cut and never fetched | 5 |
| `lotus` | The Lotus Court | an open wedge between the Bazaar and the White Gallery, a star of water with a lotus of stone | 1 |
| `rim` | The Rim | a terrace 43 m up, over the whole palace | 3 |

The numbers count each work once, in the room of its own stand. The workshop's fifteen pieces stand twice: in the
Bazaar, where they are offered, and in a gallery (`src/stone/world/twins.ts`). There are 201 stands in all, and every one is taken. New are the nine on the Upper Walk and twenty-seven in the north: nine in the cells, six in the Court of the Morning, five in the Quarry, four in the Court of the Moon, two in the Gallery of Reliefs and one in the Lotus Court. The Cleft ends in the Ambulatory, and so does every room round the court: the hall to the
north, the Nave and the Workshop on the east, the White Gallery and the Bazaar on the west, with a door between those two; the hall opens to the Descent and to a moon court on either side, and the Descent to
the Star Chamber, the nine cells and the Gallery of Reliefs, which leads through the Dark Room to the Colossus. The courts and the wedges join these again
(the Court of the Morning with the Ambulatory, the Dark Room and the Colossus; the Court of the Moon with the Ambulatory, the White Gallery and the Star Chamber;
the Quarry with the Nave and the Workshop; the Lotus Court with the Bazaar and the White Gallery), so there are ten loops and no dead end. The Rim is reached from the Upper Walk; the door below it in the Ambulatory still takes one there at once.
Beside every door and stair the plan has a place for a sign with the name of the room it leads to (`src/stone/world/signs.ts`).

After any change to the building, carve, light and check it again:

```bash
node --max-old-space-size=9000 scripts/world/bake.mjs --rays 64
npx tsx scripts/world/light.mjs hall court star --texel 7   # rooms again, light by the point; needs python (numpy, scipy, pillow) and Khronos' ktx
npx tsx scripts/world/scatter.mjs <folder of downloaded glTFs>
npx tsx scripts/world/collide.mjs
npx tsx scripts/world/settle.mjs         # cuts the gathered rooms' walls into patches, and puts the light of their corners aside; after light.mjs --gather
npx tsx scripts/look/sees.mjs out/sees.json && npx tsx scripts/look/sees.mjs --table out public/world   # which rooms can be seen from each square metre of floor, looked up in the stone itself; on runners ("sees" in the branch's name), after settle.mjs and again whenever the stone has changed: land.mjs and the tests stop at a table made for other stone, also one whose holes were closed after the bake (its name carries the hash of every part); bare.mjs lays the finished stone bare for it, and rays.mjs has to be run again as well
npx tsx scripts/world/carried.mjs --looks public/world         # the exception of 29 and 30 December 2026: see 'Where the shown stone is not the maker's' below
npx tsx scripts/look/unseen.mjs out low   # on a runner: 1,200 views from places drawn by lot; no room may show that the table does not name
npx tsx scripts/world/check.mjs
npx tsx scripts/world/roam.mjs 280
```

### Where the shown stone is not the maker's

On 29 and 30 December 2026 a few small things were mended in the finished files, without new light and without new tables. `scripts/world/carried.mjs` does it and `scripts/world/carried.json` keeps the way back; `tests/unit/stone-carried.test.ts` proves that taken back the files are the old ones byte for byte, that no corner moved more than 5 mm, and that looks, sun and rain meet the same stone. The tables say `made` for which stone they were worked out.

In the finished files, not in what the maker lays by itself:
- the Descent: the ends of the friezes on the side flights; the narrow walls behind the slabs' ends, 3 mm back (`BEHIND`); the knocked walls beside the main stair, 3 mm back where they lap under the calm ones; the sill of six landings, which goes on to the creeper (`sill`). The walls one touches (`touch.bin`) do not know that sill: a hand goes 7.5 cm into it, the eye stays 19 cm clear;
- the Quarry: the strip under the wedge holes, 4 mm back (`LAP`).

The Ring shows the light of 93eb66e3, not that of the bake of 29 December, which put hard dark patches on its ceiling at -22.5, 7, 35. Six more dark places were looked at by day, in the evening and at night on High, and the light stored there was read (Hall: -7, 11, -98.5; 11, 2, -108; -22.5, 9.5, -98. Ring: 6.5, 6.5, 45. Cleft: 4, 6.5, 48.5; -1, 6.5, 47.5). They are corners behind beams and under eaves: the light falls off softly there and has no hard edge, so they stay as they are. The relief at 11, 2, -108, in the aisle behind the lit pillars, is all but black at night.

The next bake must bring:
- these cures laid by the maker itself (`sides` and `tiers` with `BEHIND`, the strip in the Quarry with `LAP`, and the six sills laid as far as the creeper), and new walls to touch with them. Then `carried.mjs`, `carried.json` and their test go; the test says so by itself once these rooms are carved anew;
- the reason for the Ring’s dark patches, before the Ring is lit again.


Every room of the plan is lit, and nothing need be named: `scripts/world/stones.mjs` gives the carved room where its carving fits the plan, and
otherwise a plain one from the plan's own outlines, floors, stairs and openings (run it to see which is which). `bake.mjs --only ring,upper` lights a
few rooms for a trial, and `scripts/look/baked.mjs` draws them without a browser.

The mountain's outside is one skin: `mountainY` in `plan.ts` says how high it lies and is never changed for looks, because every wall that reaches the sky
ends on it; `scripts/world/kit/skin.mjs` weathers it away from the openings. Whatever stands on the mountain takes its height from `skinAt` there. After a
change to either, run `scatter.mjs` without a folder: it places stones, shrubs and grass anew, and makes the two far copies of each that the engine draws at a distance.

The bake keeps every processor core busy, so it belongs on GitHub's machines: push to a branch named `look/light-whole…` for the whole mountain. One
machine lights every room at the corners of its stone; then the rooms are shared out among eight, each lighting its own a point every 7 cm; a last job
gathers them and prints what each room weighs; what a visit costs on each kind of machine, and what it may cost, says `scripts/world/budget.mjs`. `look/light-few…` lights only the rooms named in `.github/light-rooms`
(one line to a machine) and pictures every room before and after. A new room needs the others' light as well: `look/light-few-corners…` lights all rooms by their corners first.
`look/light-sizes…` works out no light at all: it lays every room out, fills the map from
the corners and weighs it, in a few minutes. `look/light-again-weigh…` only counts: `light.mjs --weigh [rooms]` says from the layout what each room will weigh
and how full its map is (1.74 bytes a point, 0.66 for its coarser copies, 19 a corner of stone, as measured, of which the host sends about half), and the unit tests run beside it. Fetch the result from the run (`.github/workflows/light.yml`). For one new stand,
`scripts/world/bake.mjs --probes` traces only the light where things stand.

How a room comes by its light map: `geometry.mjs` lays its patches out flat as it makes them, and `scripts/world/charts.mjs` lays out everything else, so
any stone will do. Points lie 7 cm apart up to 2.7 m above the room's own floor, 11 cm to 5.6 m, 17 cm above. Pieces that meet share their light along the cut. The browser
shows a room in the light of its corners until its map is here (`src/stone/engine/carved.ts`). A room comes in three steps (`src/stone/engine/ahead.ts`): all it needs to stand, its stone and its light at every second point;
its works as they look from afar; and then what only shows from near by, the finest points and the works' near copies. What is seen from
the cleft stands before the doors open; then come the first two steps of all other rooms, what will be seen soonest first, then the third steps. A room is put up in one
frame and drawn into the maps of the suns and the rain that are there already (`scripts/look/arrive.mjs` watches it). `scripts/look/lead.mjs` walks the fastest runner through the plan against a line of so many megabits.

The lamps on the works have a strength for every room (`src/stone/engine/lamps.ts`; a room without one fails the build) and are neutral to the eye, so that grey stone looks grey. The lightest setting takes maps half as fine, and so does a device that cannot read packed pictures.
Every picture lies there in two files: its finest points, and all the coarser copies, which are the lighter setting's whole picture. The others fetch both and put them together.

A stone that stands many times in a room (the hall's pillars) is one model, drawn finer the nearer it is: a room's file exports `REPEATS`
(`scripts/world/pillar.mjs` says what each kind must bring). The hall has eight kinds, dealt so that no two neighbours are alike (`KINDS`, `STANDING`). Sheets of carving are numbered in `TILE` there; each room packs only those its stone names.
Sheets 0 to 7 are worked out (`relief.py`), 8 to 17 come from scans or stand for bare stone (`scans.py`: 14 a dressed wall, 15 broken rock, 16 worn slabs, 17 rock worn by water; 38, 39 and 48 the court's slabs, 46 and 47 the same where everybody walks, 40 the Upper Walk's walls),
20 to 27 are cut from scans whole (`cuts.py`; 27 has the four creepers of the pilasters), 32 to 34 are coloured stones let into marble (`inlay.py`: colours, not heights) and 37, 41 and 42 the White Gallery's fine creeper, leaves, irises and six garden plants (`scroll.py`); all these marble sheets are drawn for this museum after Mughal work, from no scan. 49 is the creeper beside the great stair of the Descent (`stair.py`, drawn for this museum) and 50 to 56 the pond at night on the outer wall of the Court of the Moon (`pond.py`, drawn for this museum: 15 upright fields in which the moon grows, 12 broad ones). 45 and 60 to 62 hold the couples and riders on the heads of the Nave's pillars and 63 and 64 the seven figures in the niches of its aisles (`figures.py`, cut out of the scans once and kept in `scripts/world/data/figures`); their heights go by a scale of their own, and `kit/round.mjs` makes bodies of them whose edges go back under themselves. In the Nave the wash of ochre, the dark foot and the smoke are the picture's, not the stone's (`shaders.ts`); the trace of a painted creeper under the string course of its aisles is drawn, after no one pattern. 70 and 71 have the climbing creepers between strings of pearls in the Sanctum's sunk fields and 72 the lotuses in the passage that leads into it (`leaves.py`, drawn for this museum with the tools of `stair.py` and `pond.py`). 75 and 76 have the creepers that climb posts and pilasters (`climb.py`: two broad, four narrow) and 77 a face of rock in rows of the pick (`hewn.py`), all three drawn for this museum. 65 to 67 are the procession round the foot of the Court's wall: elephants (65) and horses with grooms, bulls and lions (67) after the wall of the Hazara Rama temple at Hampi, whose bodies and strides they keep while the details are drawn for this museum, with the elephant of Angkor among them (`beasts.py`), and geese, all drawn (`geese.py`). Every beast is a piece of its own, so the wall lets them follow one another as it likes. They are drawn when first asked for, which needs python. After using a scan anywhere new, run
`npx tsx scripts/world/carving.mjs`: it writes `src/stone/world/carving.json`, the list of scans, makers and rooms that the credits page names: the sheets, the sixteen panels of the
Gallery of Reliefs and the colossus. `tests/unit/stone-credits.test.ts` fails when a scan that the carvers' scripts read is not on it.

Everything that stands is drawn, room or hill, and only what lies outside the picture is not: every list of rooms and doorways tried before forgot an opening, a lattice or a dome over a wall.
Stone hidden by other stone is not lit (the walls' distance is drawn first). A table worked out from the stone (`sight.bin`, `sees.mjs`) says which rooms are fetched first and which may
leave a small machine's graphics chip; `unseen.mjs` proves it from other places. Works behind stone are drawn: asking the graphics chip
which are hidden gave its answer a picture late, and a work showed a moment after the pillar before it had gone. Every block also has lists of fewer faces over the same
corners, at most 1, 2 and 4 cm off, and takes the coarsest that is less than half a point of the screen away from the true one. A room's file may cut its
own blocks: `Z.<room>.sector = (x, y, z) => number`, best above 30,000 faces each. `scripts/look/turn.mjs` (`same`, `cost`) and `scripts/look/places.mjs`
show that the picture stays the same, and what each of these saves.

## The works

`src/stone/world/collection.ts`, with `collection-2.ts`, `collection-3.ts` and `collection-4.ts`, holds the 186 works the museum opens with. Each says
where it stands, how tall it is shown, who scanned it and under which licence. Curators' published edits win over these files.

| Gathering | Works | Rule |
|---|---|---|
| The workshop | 15 | described only by what can be seen. Twelve are `confirmed: false` and say so; the elephant, the owl and the peacock are confirmed as stone |
| India and its neighbours, the world | 171 | title, place, date and material as their own museum or scanner states them |

| Licence | Works | What it asks |
|---|---:|---|
| CC BY 4.0 | 117 | credit wherever the work is shown; three of them are shown by permission |
| CC0 | 54 | nothing; credited all the same |
| Workshop | 15 | the workshop's own |

Three Egyptian statues have pages that say CC BY and a text that asks for study use only. They are shown by permission
(`cleared` in `src/stone/world/sources.json`). They are looked at here and never handed over as files: their panels offer
no view in one's own room (`BY_PERMISSION` in `collection.ts`). Links, authors and licences are read from each source page by
`scripts/pieces/sources.mjs` and checked by `tests/unit/stone-collection.test.ts`.

To add a work, follow [CONTENT_CAPTURE.md](CONTENT_CAPTURE.md).

| Field | Meaning |
|---|---|
| `id`, `title`, `place`, `date`, `material`, `text` | the label; empty when nobody has said |
| `slot` | a stand in `SLOTS`; one work each |
| `height`, `real` | height as shown, and the true height when it is known, in metres |
| `model` | `/pieces/<id>` for a built-in work, or a file from the media library |
| `credit`, `license`, `source` | shown on the work's panel, on `/credits` and on its card |
| `confirmed` | `false` shows the note that the workshop has not confirmed it |
| `held` | keeps it out of the public museum |
| `mount` | a bronze cup for a work that ends in a point or an uneven break |

A work shown larger than life says so in the first line of its label, with its true height. From three times its true size on, a copy at true size stands at the front corner of its stand, if there is a free place that hides next to nothing of the work (`src/stone/world/copy.ts`). Works that rest on a sill or a slab carved with the room get no stand of their own (`src/stone/world/beds.ts`).

## Project structure

| Path | What it holds |
|---|---|
| `src/stone/world` | the plan and the collection, touch, the body, the way a click walks; pure data and sums |
| `src/stone/engine` | the renderer, walking, water, rain, cloth, birds and fish, the photograph |
| `src/stone/ui` | everything drawn over the picture: entry, toolbar, side panel, work panel, map, film, options |
| `src/stone/sky` | where the sun stands for the visitor, and the light that gives |
| `src/stone/sound` | the soundscape and the spoken captions |
| `src/stone/making`, `src/stone/games` | the demonstrations, the games and the masons' marks |
| `src/stone/market`, `app/bazaar` | the Bazaar |
| `src/stone/live-visitors`, `src/stone/xr` | other visitors and led tours; headsets and one's own room |
| `src/stone/content` | what is on show: rules, loading, the studio's preview |
| `src/stone/sutradhar`, `src/museum/sutradhar` | what curators can set in Sutradhar, and where each value is read |
| `src/stone/i18n` | English and the twenty-two languages of the Eighth Schedule; `docs/VISITING.md` says how a text is changed |
| `src/admin`, `src/server`, `app/api` | the studio and its server |
| `src/museum` | parts kept from the older museums: the API client, analytics, error reports, the deep zoom viewer |
| `scripts/world`, `scripts/pieces` | carve and light the rooms; prepare the scans |
| `scripts/look`, `scripts/games`, `scripts/making`, `scripts/sound` | look at, play and measure the result; make pictures and sounds |

## Light and graphics

| Part | How |
|---|---|
| Hours | bounced light is traced beforehand for day, evening and night, and blended to the height of the real sun at the visitor's clock and place. The height is real, the direction is not |
| Direct sun | one shadow map for each sun, drawn when the hour changes |
| Night | a large moon, 9 degrees wide where the real one is half a degree, stands where the night's shadows say (`src/stone/engine/moon.ts`) |
| Oil bowls | where a carved figure stayed too dark by night to be made out, a small bowl burns on the sill of its niche, to one side and never before it (`src/stone/world/nightbowls.ts`). `scripts/world/bowlspots.mjs` finds the place, `scripts/world/bowlfill.mjs` lays the light into the finished sheets, with the side it comes from, by which the carving is shaded, and touches nothing else; a new bake lights them by itself. One figure in the Hall has a bowl on either side, for each alone left half of it in shadow. The body of every small clay bowl, with oil, wick and the shadow under it, is the engine's (`src/stone/engine/alight.ts`, `sillBowls`); over the older ones, which are carved with their room, it is laid as a slightly larger one. The Sanctum's low brass lamp is done in the same way (`src/stone/engine/lowlamp.ts`): turned as finely as the tall one across from it, some millimetres over the carved one. The photograph takes its light from the corners of the stone, which do not hold these bowls until that bake |
| Clouds over the Rim | only there, and in flight over it: heaped clouds round the horizon, which come up in five seconds when one steps out (`src/stone/engine/clouds.ts`). They are those of the museum of metal, turned so that this museum’s sun and moon light them. `?clouds=off` leaves them out; cloud set in Sutradhar thins them |
| Rain, storm | chosen in the sky menu. Rain: grey sky, streaks, wet stone and rings on the water, only where no roof is above; the stored light is a dry day's, dimmed. The storm adds gusts, puddles, lightning and thunder; with reduced motion no bolt is drawn |
| Lamp | `F` lights the way and brings out the carving; on an open work it can be moved |
| Water | ripples, splashes and bubbles answer the visitor (`src/stone/engine/water.ts`) |
| Photograph | the view is held still and path-traced, 48 passes, 96 on High; on Low the view is saved as it is. What stone mirrors has the colour it has beside the mirror; where a lamp's brass bowl is mirrored every other ray is sent to it, each counted by how likely it was, so that its glint is as bright as ever and without grain (`src/stone/engine/glints.ts`; the bowls the way one looks and in one's own room come first in its list). The card gets it in pieces, which grow and shrink by the time each took (`src/stone/engine/pieces.ts`), and nothing else that is still coming in is handed to it meanwhile. Run `trace` by hand with `photograph` to take and measure it on a runner, with `against` beside another commit's engine |
| Memory | the page lets go of its own copy of a near or whole scan as soon as the graphics card has it (`handedOver`, `src/stone/engine/lean.ts`); clicks, outlines and the photograph read the light copy, which stays. On a device held in the hand files that have been unpacked go too, down to 80 MB, but only once the browser has given one back at once, and never the light copies (`Rooms.sparing`, `src/stone/engine/rooms.ts`). There too the scans' pictures of 1024 dots and more are packed by the graphics chip itself (ASTC 4×4, every level, a quarter of the memory: `src/stone/engine/astc.ts`, `packer.ts`), so the download stays the same; a work is shown with its pictures as they came and they are packed afterwards, in the quiet (`PACKING` in `packer.ts` switches it off); the unpacked picture goes when the packed one stands, and where a small trial at the start fails all stay as they came. Great pictures can go over in strips, one in a frame, so that the page does not stop for them (`STRIPS`); this is switched off, as on a OnePlus Pad 4 the White Gallery was then calm after 32 seconds and not after 24. `packed` with some works' ids sets such pictures beside today's. Run `trace` by hand with `held` and a commit to measure the White Gallery beside that commit, compare every point of walk and photograph, and lose the graphics there (`scripts/look/held.mjs`, `scripts/look/regain.mjs`) |

The walking view reads stored light. It is not real-time ray tracing and must not be described as such.

| | Low | Medium | High, Ultra |
|---|---|---|---|
| Canvas pixels to a page point, at most | 1 | 1.25 | 2 |
| Stone textures | 512 | 1024 | 2048 |
| Edge smoothing | 2 samples | 4 | 4 |
| Sun's shadow map | 2048 | 4096 | 4096 |
| Mirror in the water | none | half size | three quarters |
| Contact shade in corners | off | on | on |
| Close copy of a work within | 9 m | 26 m | 40 m |
| Whole scan of a work within | · | 7 m | 14 m |

- **Auto** judges the machine once (`detectTier()` in `src/stone/ui/prefs.ts`). Below about 48 frames a second the resolution steps down, never
  under one pixel to a page point; after that the water gives way. **A level the visitor picks is pinned**: nothing gives way.
- **Ultra** draws the same picture as High: any level the visitor picks is held at full resolution, and only Auto steps down. Changing the level loads the museum again and puts the visitor back where they stood.
- **Every frame is whole.** Older frames are not blended in, so nothing smears. Opening a work brings the picture back to the screen's full size, and it stays there while the work is open.

What is downloaded, and when:

| File | All works | When |
|---|---:|---|
| `<id>.far.glb`, light copy | 33 MB | with its room, once the room's stone and light are there |
| `<id>.glb`, close copy | 312 MB | after these of all rooms, nearest room first; on Low, as one walks |
| `<id>.full.glb`, every triangle of the scan | 1,054 MB | as one comes near on Medium and High, and when a work is opened |
| `<id>.steps`, `<id>.full.steps`, coarser faces over the same corners | 86 MB | each with its close copy or whole scan |

The loading screen waits for the Cleft, for the rooms seen from where a visitor lands in the Court, and for those under the flight in (`entrance` in `engine/ahead.ts`), and each is lit while the next is still coming: at most 125 MB on Low and Medium and 143 on High (`scripts/world/budget.mjs` checks it). On a line slower than about 25 Mbit/s the doors wait up to
5 seconds more, so that the rooms beyond keep ahead. The flight in needs seven rooms, and they stand before the button is there; if one is missing, the visit begins on foot in the Cleft after about a second. Whoever skips the flight lands in the Court, which is made ready while they fly.

After 9 seconds *Enter without waiting* is offered. One press is enough: the visitor goes in by themselves, on foot, as soon as the Cleft stands. Stands stay empty until their work is here, and a line says how many works of the room are still coming.

The order is kept by `engine/rooms.ts` and `engine/ahead.ts`: it is asked again before every file, so it turns with the visitor. Only the order differs; no file is made smaller. A jump to
another room is dark for 0.45 seconds at most for the finer things and 1.7 for the whole room (`opens` in `engine.ts`, `cut()` in `ui/session.ts`). Whoever goes to a room that is not here yet stays
where all is whole and goes on seeing it, while a bar names the room and how far it is; after 20 seconds of silence it says that the line is gone. With the browser's data
saver on, or on a very slow line, only the near rooms are fetched, and close copies arrive as one walks. A file that fails is asked for again when its work is met. `scripts/look/rooms.mjs` checks all this in a browser.

Every download goes through `engine/again.ts`: one that is lost (no connection, 5xx, 429, a body that breaks off, 15 seconds of silence) is asked for again
after 0.4, 1.2 and 3 seconds; a 404 is not. A line gone silent is asked again without end, in pauses of up to 30 seconds. What the opening needs is not given up while the line still brings
anything; only when nothing at all has come for a minute and the question is refused again does the page show its message with "Open it again". A room's file is asked for in the background until it comes. All of it ends when the visitor leaves. A new download uses `bytes`, `json`, `blob`, `image` or `parsed` from there, never `fetch` alone.

### A slow line, and a CDN that is away

The rooms' files and the sculptures are asked for at the museum's CDN first, by their full address (`engine/home.ts`).

| What happens | What the museum does |
|---|---|
| The line is slow | Six large files come at a time below 1 MB/s, 12 from 1 MB/s, 24 from 2.5 (`engine/lanes.ts`). The page and its helpers for pictures share one queue |
| Nothing comes from the CDN for 3 seconds | It is asked by `HEAD` for that very file, past the service worker, and has 10 seconds to answer. Any answer below 500 counts, and so does any byte: silence alone proves nothing |
| It does not answer | It is left alone for 5 minutes. One that says nothing at all is left after about 13 seconds, one that refuses at once |
| One file breaks off, or alone stands still for 45 seconds after its first byte | It is asked for again at the CDN, past the service worker, and only then at the site. What has come is kept, and only the rest is asked for (`Range`); the shapes of the rooms, `world/*.glb`, are sent packed and cannot go on where they stopped, so they are not let go of while bytes come. What the page gives up the service worker gives up too |
| The CDN is away | Rooms come from the site. So do the light copies of all sculptures and the lists about them, 33 MB, from a second home: `/spare/<release>/`, which `scripts/deploy/spare.mjs` puts into every deployment. The closer copies are at the CDN only and are asked for again until it is back |
| One jumps back to a room | The works of a room stay after it was last seen, six minutes on High and two on Medium, except on touch devices. Works whose files are still on their way never hold up those that are here (`begins`) |
| Even a light copy cannot be had | "Some sculptures could not be downloaded. Trying again" stands at the top for as long as a stand in sight is empty |

Seconds from opening the page to *Enter* on High, 31 December 2026. One run each unless two figures stand:

| Line | Before (`b93d34d1`) | Now | Where |
|---|---:|---:|---|
| as it comes | 87 and 99 | 41 | Windows PC with a graphics card |
| 6 Mbit/s | 252 | 206 | the same PC, the line held back by a relay |
| 3 Mbit/s | 493 | 386 | the same |
| 70 Mbit/s, the CDN refuses | not measured | 90 | hosted Mac, 16 Mbit/s from the site |
| the same, the CDN says nothing | not measured | 78 | the same |
| the same, the CDN has none of the files | not measured | 80 | the same |

In the last three cases no sculpture was missing in sight at any look in the 45 seconds after *Enter*. The 6 Mbit/s run asked for four files twice, one of them in the end at the site.

The version after that beside `4e911f70`, 31 December 2026, one visit each on hosted Windows machines without a graphics chip. They need two to four seconds for one picture, so the two columns are to be compared with each other, not with the table above:

| Seconds | 4e911f70 | Next |
|---|---:|---:|
| Link to inside, as the line comes | 157 | 118 and 145 |
| Link to inside, 6 Mbit/s | 246 | 229 |
| Link to inside, 3 Mbit/s | 495 | 427 and 421 |
| *Enter without waiting*, link to inside, as it comes, 6 and 3 Mbit/s | not offered | 75, 110 and 172 |
| Back to the Rim, the Hall and the Stepwell, 6 Mbit/s | 47, 26 and 64 | 6, 6 and 3 |

The same on one hosted Mac with a graphics chip, on High, as the line comes, one visit each. Here the seconds are a visitor's:

| Seconds | 4e911f70 | Next |
|---|---:|---:|
| Press on *Enter* to inside | 18.9 | 0.8 |
| Link to inside | 60 | 25 |
| Skipping the flight, until one walks in the Court | no flight was offered | 1.1 |
| First jump to the Rim, then the Hall, then the Stepwell | 33, 20 and 7 | 33, 25 and 13 |
| Back to the same three | 4, 3 and 5.2 | 1, 0.8 and 0.7 |

The door opened 11 seconds sooner in that visit, so more was still to come at the first jumps. A jump at once after the door into the farthest room, the Dawn, by turns three times on one Mac: 48, 39 and 40 seconds against 50, 62 and 46; counted from opening the page, 69, 57 and 60 against 86, 80 and 67.

A room somebody waits for is made ready in small pieces between the pictures of the place they still see: 5 thousandths of a second in each where pictures come quickly, three tenths of the picture's time where one takes over 0.04 seconds, and half of it, a second at most, where one takes over 0.2, as without a graphics chip (`bit` in `engine/pace.ts`). There every picture is also followed by a rest (`Spare`), only what one sees on arriving is tried out before, the water's reflection is left out while the eyes are shut (`unseen`), and the flight over the mountain goes by the clock, in three pictures at least (`flown` in `engine/time.ts`); where one picture takes more than a second there is a cut instead. On every machine one arrives only when what the room's polished floor mirrors has been drawn in the room's own light (`bleak` in `engine/engine.ts`). The same holds for what stands on the platforms, the demonstrations, the games' tables and the counter (`laid` in `engine/ahead.ts`, `laidOut` in the engine): they used to come in some seconds after the room. `node scripts/look/press.mjs <address> floors` goes to every room and is red if anything of it comes in later, by name and by two pictures laid upon each other (`scripts/look/later.mjs`).

The first jumps on High on one hosted Mac, 31 December 2026. Pressed as soon as one can, three pairs by turns, to the Rim 4.4, 5.1 and 4.8 seconds against 17.9, 20.9 and 20.9; then to the Hall 17, 13.5 and 14.4 against 9.9, 7.9 and 7.6; then to the Stepwell 3.8, 7.8 and 5.5 against 1.3, 4.2 and 3.5. The Hall is asked for 16 to 26 seconds sooner there, while more is still to come; all three together take 25.2, 26.4 and 24.7 against 29.1, 33 and 32. Asked for at about the same second after the link, one pair: 4.9, 11.8 and 1.4 against 35.4, 15.1 and 7.4 (`jumps` and `jumpsat` in `scripts/look/trials.json`).

A photograph on High on one hosted Mac with a graphics chip, six passes, one run each: 20.5 seconds in the Nave, 17 in the White Gallery, 19.4 in the Court and 9.1 in the Cleft, against 28.8, 28.6, 39.3 and 17.3 before nothing else was handed to the card meanwhile; the pictures are the same but for a few points in ten thousand. The longest single pieces, 0.5 to 1.4 seconds, are the first use of a program and cannot be divided.

- `gh workflow run trace.yml --ref <branch> -f arrival=trials` measures a branch beside the live museum: from the link to *Enter*, from the press until inside, the way in without waiting, jumps back, and pictures. `scripts/look/trials.json` lists the trials and `-f trials=enter,back/3` picks some.
- `CDN=refuse|hang|missing|bare node scripts/look/coming.mjs <address> high 70/16 out` plays a CDN that is away; `bare` takes the light copies away as well.
- `tests/unit/stone-home.test.ts` holds these rules one by one.
- Not measured yet: how long a jump into a far room takes on a slow line, and a slow line on a phone.

## Demonstrations, games and the passport

| Station | Where | What |
|---|---|---|
| `making-quarry` | Workshop | Splitting the rock |
| `making-figure` | Workshop | Block to figure |
| `making-jali` | Workshop | The pierced screen |
| `making-lathe` | Workshop | The turned vessel |
| `making-inlay` | Workshop | Stone set in stone |
| `making-gold` | Workshop | Gold set in stone |
| `game-carve` | Workshop | Carve: take up the chisel |
| `game-hunt` | Court | The Mason's Eye: find a sculpture from one small detail |
| `game-mend` | Nave | Mend: put a broken sculpture back together |
| `game-inlay` | White Gallery | The Inlay Table: design a flower in coloured stone |
| `game-atlas` | Descent | Where in the World: send each sculpture home |
| `market-desk` | Bazaar | the Bazaar's counter |

A demonstration runs in the room for about a minute, with its steps and sources beside it (`src/stone/making/words.ts`). A game covers the view and the
museum rests until it is closed. Each is downloaded only when someone comes to it.

- **Passport.** 33 seals: twenty-one places and twelve things done. It stays on the device (`src/stone/ui/passport.ts`).
- **Masons' marks.** Twelve are cut into corners of the mountain; the passport gives clues, and two have to be swum to (`src/stone/world/marks.ts`).
- **Moments.** Seven that can be had again, each in its best light: the arrival, the pigeons, the Nave, the fall, the dive, the Colossus, the Rim (`src/stone/world/moments.ts`).
- **The guided tour.** On foot through every room, in `src/stone/tour`. Its stops are ids of rooms, works and demonstrations; where one stands is worked out from the plan, and what is said is the room's description or the work's own label, so it follows the studio and the plan by itself. A work that is put away is passed over. The way is found as for a click on the floor. A test walks the whole tour.
- **Seen from above, the family trail, sounds in words, curators' tools.** `src/stone/aloft`, `trail`, `sound/captions.ts`, `staff`; test: `tests/unit/stone-options.test.ts`, in a browser `scripts/look/more.mjs` on a branch `more/…`.
- **Photo mode.** `P`. Eighteen framed views, *Live light*, and *Ray-trace* for one picture. A view is an id of a room, a work or a moment, an angle and a lens; test: `tests/unit/stone-frames.test.ts`.
- **The film.** 80 stops in 6 minutes 29 seconds, by day, evening and night; the first 58 seconds are the arrival. It can be paused, moved along and read aloud. Curators can replace it in the studio.
- **Languages.** Everything a visitor reads, the demonstrations, games and the Bazaar too, is in English and in the languages of the Eighth Schedule; the museum offers only those that are complete. All but the English are machine drafts that a native reader must check, and the museum says so. In the credits, makers' names and the paragraph on the carving stay in English.

## The Bazaar

| Part | How |
|---|---|
| What is offered | the workshop's own pieces only. A museum's scan, a piece on hold and anything named ivory are refused on save, on publishing, on reading and on enquiry (`src/stone/market/rules.ts`) |
| Prices | the fifteen opening prices are the museum's estimates, in rupees, shown as "About ₹…". Nobody can pay one |
| Enquiry | a basket, a message and a way to reply; the visitor gets a short number, the workshop answers from **/admin → Bazaar** |
| Commission | a figure, vessel, screen, panel or tablet, 10 cm to 3 m high, with stone and finish. A wish, not a promise |
| Payment | built and off, because no payment company's keys are set: [PAYMENTS.md](PAYMENTS.md) |

## Map and side panel

The map stands at the lower left, as the whole plan or as a round map that turns with the visitor; `Shift M` opens it over the screen, and a room
tapped there is a room travelled to. It draws itself from `plan.ts` (`src/stone/ui/plan2d.ts`), so a new room appears by itself; its name needs
a place in `src/stone/ui/planNames.ts`. The side panel lists everything the museum offers from one array, `ENTRIES` in `src/stone/ui/Panel.tsx`:
works, things to do, passport, film, a map of India, light and rain, lamp, picture quality, sound, moments, photograph, cards, links, live visitors,
guest book, account, headset and help.

## Sound

`src/stone/sound` plays the footsteps, water, wind, birds, wings and tools in `public/sound`, which `scripts/sound/make.mjs` made for this museum, and makes the
rest in the browser. None of these was recorded at a real place. The storm is real: thirteen claps of thunder and three rains in `public/sound/storm`, all CC0 or in the public domain
(`recordings.json`), fetched only when rain or storm is chosen. By night crickets sing wherever the sky is open; they fall silent in the rain and when one comes near (`crickets.ts`).
How long a room rings is worked out from its size and stone in `rooms.ts`, not picked by ear. The film's captions can be read
aloud by the device's own voice. Sound credits are on `/credits`. The loudness has been measured by a robot; nobody has judged the mix with headphones.

## Other visitors, led tours, VR and AR

| Feature | State |
|---|---|
| Other visitors | small lights without names. Hidden until `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set |
| Led tours | a signed-in curator leads; others follow, chat and raise a hand. The docent's messages are signed. Also needs `LIVE_TOKEN_SECRET` |
| VR | the button appears where the browser offers a headset. Tried in Meta's emulator only; nobody has worn it. [src/stone/xr/README.md](../src/stone/xr/README.md) |
| A work in one's own room | from a work's panel, on phones that can (`src/stone/xr/ar.ts`). Not tried by hand on a phone |

How a tour proves who leads it is in [API.md](API.md#live-guided-tours--presence).

## Validation scripts

| Command | What it does |
|---|---|
| `npm test` | the unit tests in `tests/unit` |
| `npx tsx scripts/world/roam.mjs 280` | robots walk, climb and swim at random; nobody may get stuck or fall out |
| `npx tsx scripts/world/check.mjs` | finds holes in the palace, boards that are hidden or hang in the air, and stone of one room that lies over the next room's floor (`strangers.mjs`); counts faces of the carving that show their back (`folds.mjs`) and fails if there is one |
| `npx tsx scripts/look/heavy.mjs out` | the most triangles each room asks for, and from where |
| `npx tsx scripts/world/sun.mjs` | finds sunlight that comes through rock |
| `node scripts/pieces/winding.mjs` | finds models that face the wrong way |
| `node scripts/look/play.mjs <base> <folder>` | plays a running production build with a real mouse and keys |
| `node scripts/look/sky.mjs <base> <folder>` | the same for the time dial, travel and the collections |
| `node scripts/look/shoot.mjs <folder>` | pictures from fixed places, with the graphics time of each |
| `node scripts/look/trace.mjs <base> <folder>` | how bright every frame is, to find blinks |
| `node scripts/look/cost.mjs <base>` | what each part of a frame costs |
| `npx tsx docs/tools/capture-landing.mjs <base>` | takes the landing page's pictures again |

The scripts in `scripts/look` need Chrome (`CHROME_PATH`) and a graphics chip. Frame times on an ordinary laptop have not been measured.

## Design assumptions

- The palace is imagined. It borrows ideas from rock-cut architecture, and copies no real place.
- The land beyond the rim is a real survey of canyon country; the credits name it.
- The great panels and the colossus are carved from the forms of scans in the collection; nothing is drawn in. Each opens the work it was carved after.
- The figures on the heads of the Nave's pillars and in the niches of its aisles are cut from scans of reliefs too. A relief has no sides or back, so three things there are the museum's own: the depth is stretched, every limb is rounded off and turned back at its outline, and the figures are put together and some mirrored. The surfaces were rubbed down to one wear. The pair in the third niche of the north aisle is Queen Maya, holding the branch, and the woman who supports her, from *The Birth of the Buddha*; the halo behind the queen, the shells behind two other figures and two of the three kinds of rosette beside the niches are drawn, not scanned.
- Nothing about the workshop's pieces is claimed until the workshop says it.
- Holes in two scans were closed with plain stone, and this is recorded as the museum's own repair ([AUDIT.md](AUDIT.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
