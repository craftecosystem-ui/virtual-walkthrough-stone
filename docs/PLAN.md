# Writing a plan

> The tables on the court and the northern half further down were written while these rooms were built. All of them have since been carved, lit and pictured, and have been online since
> 25 December 2026; all 201 stands are taken, and a new room now needs its words in every language of `src/stone/i18n/languages.ts`.

The museum's plan is data: `LAYOUT` in `src/stone/world/plan.ts`. `lay()` (`layout.ts`) turns it into the functions everything walks by; the map, the studio, the robots and the tests read the same data.

| Part | What it says |
|---|---|
| `rooms` | An outline, its zone, floor height `y` (a number or by place), ceiling `h` (none: open sky). `level` for a floor over others, `within` for a room that stands in another's open air |
| `doors` | The rooms `a` and `b`, the middle of the door at each wall (`p`, `q`) and a width. Any angle. Two heights `y` make it a slope or a bridge |
| `stairs` | A turning stair: middle, radius, the two floors, and the compass direction one enters and leaves by. Its doors, turns and the hole in the floor above follow by themselves |
| `solids` | What nobody walks through: pillars, pools, plinths; `in` names the rooms and doors it stands in, `but` the ways through it |
| `meets` | Rooms that run into one another without a door |
| `lands` | Whose ground a spot is, rock included; the first that holds it. `over`: only from that height up; `aloft`: it lies over another room, and without a height that one is meant |

Outlines (`outline.ts`): `box`, `block`, `circle`, `ring`, `frame`, `sector`, `star` (squares turned over one another), `poly` with holes, `strip`, `cut`. Directions are in degrees from north, sunwise.

## Heights

Floors may lie over one another, so every question to the plan comes with a height: `groundY(x, z, y)`, `zoneAt(x, z, y)`, `poolAt(x, z, y)`, `walkable(x, z, y, obstacles)`. TypeScript refuses a call without one, and `tests/unit/stone-heights.test.ts` reads the scripts, which TypeScript does not. A floor counts as one's own within 0.9 m (`NEAR`).

| You have | Ask |
|---|---|
| Feet | `groundY(x, z, y)`, `zoneAt(x, z, y)`, `walkable(x, z, y)` |
| Eyes | the same with `y - EYE` |
| Something in the air: a lamp, a camera, a sound | `zoneUnder(x, z, y)` |
| Two places that look close on the plan | `parted(a, b)`: a floor lies between them |
| A room's arrival, a work, a station, a moment | its own height is with it: `Pose` is `[x, z, yaw, pitch, y]`, `Zone.floor`, `Slot.y` (top of the stand), `Station.y` |
| Really no height: a link from before there were any | `MEANT`, the one floor the plan means for the spot. The same test lists who may use it, each with its reason |

The test also walks a small museum of three storeys (`tests/unit/small-plan.ts`): clicks, map, sound, tour, headset, links and falls, with the same work standing at the same spot on every floor.

`Way` finds a way within a storey on the stone itself; between storeys, and round long galleries, it follows the plan's doors and stairs.

## Before anything is carved

`faults()` (`layout-check.ts`) names rooms that overlap or have less than 1.2 m of rock between them, doors that miss their room or run into another, floors nobody can reach, and stands in the wall, in the wrong room or out of reach. `tests/unit/design-plan.ts` writes the approved plan in this form and `stone-shapes.test.ts` checks and walks it, on rough stone made from the plan alone (`stone-of.ts`).

`scripts/world/plain.ts` cuts the museum's own plan out of the mountain in plain volumes, with no carving. While the plan is ahead of the carved palace, `CARVED` in `tests/unit/stone.ts` is false and the tests walk on these; `roam.mjs --plain` sends the robots over them, and `plain-look.mjs` draws them. Set it to true again after the bake.

After carving: `npx tsx scripts/world/roam.mjs` looks at every floor on every level, walks every stair both ways and roams.

## A new room: what it needs

For each new room, in this order. **T**: TypeScript stops you if it is missing. **t**: a test does. **–**: nothing does, and the room is quietly wrong.

**Plan** (`src/stone/world/plan.ts`)
- [ ] `ZoneId` **T**; `ZONES`: English name, line, `arrive` and `floor` **–** (everything below that a test finds, it finds through `ZONES`)
- [ ] `LAYOUT`: the outline with `y`, `h` and, over another floor, `level`; doors with two heights for a bridge; stairs; `solids`; `lands` **t** (`faults()`, once the plan is passed to it)
- [ ] `SEES`: itself and every room seen from it **T**, and the new room in the lists of those that see it **–**
- [ ] `OPENINGS`: the box of each opening it is seen through **–** (without one the whole room is drawn). A room seen both through a door and from above needs a box that holds both
- [ ] `slot(...)`: for a raised floor give `y`, the top of the stand, not the height of the floor **t**. `at(...)` for stations: the last argument is the floor **t**
- [ ] Lamps at their true height, so that `lampsIn(zone)` finds them **t**
- [ ] Open to the sky: `AIRS` (how far up it is still that room) and `SKIES` (no bush or boulder over the hole) **–**
- [ ] Water: a pool in the plan, and its surface in `engine.ts` **–**

**Stone and light**
- [ ] nothing for the bake: `scripts/world/stones.mjs` takes every room from the plan, plain at first (outline, floors, stairs, openings). To carve it: its walls, floor, ceiling and lamps in `scripts/world/rooms/<room>.mjs`, named in `geometry.mjs`, then `npx tsx scripts/world/stones.mjs --carved <room>`, which remembers the outline the carving was made for. A room whose outline or doors change later goes back to plain until it is carved again and that is said **–**
- [ ] `engine.ts`: `EXPO`, the exposure at three hours **T**; `INDOOR` (dust, no sky), `CUBES` (what polished stone mirrors), `WHITE` (colour of the light) **–**
- [ ] `shaders.ts`: courses, wetness and colours that are tied to a place in the world **–**
- [ ] `visitor.ts` `surfaceAt`: what is underfoot, else stone **–**
- [ ] Baked again: light, probes of every slot and station, `scatter`, `collide`; then `check`, `sun` (add the room to its list), `roam`
- [ ] Its files load with the room: what is carved for one room alone is fetched like the relief panels, by `seen(zone)` **–**

**Sound**
- [ ] `sound/rooms.ts`: the room in `rooms()` with its size and six faces **T** (`RoomId`) **t**; `PORTALS`, every way in and its area **t**; `OPEN` if it has the sky **–**; what sounds in it **–**
- [ ] `sound/index.ts`: `SKY`, `LIFT`, `AIR_IN` **T**
- [ ] `sound/captions.ts`: `OPEN`, `ROOM`, `CHIRP`, what is heard in words **–**

**Words and pictures**
- [ ] `i18n/core.ts` `ABOUT` **T**; `rooms` in `hi.ts` and `bn.ts`: name, line, about **T t**
- [ ] `map.short.<id>` in three languages, for the small map; without it the full name is used **–**
- [ ] Map: a name lands by itself; by hand in `AT` of `plan2d.ts` if something stands in the middle **t** (names that overlap). A new `level` makes a new sheet, which the map shows to whoever stands on it, and a button for it: its name is `map.floor.<level>` in three languages **t**
- [ ] `ui/seals.ts`: a seal for the passport **t**, and the number of seals in `docs/MUSEUM.md`
- [ ] Home page (`app/page.tsx`): its words in `TEXT` **–**, and a real picture taken by `docs/tools/capture-landing.mjs`, which writes `captured.json` **–**
- [ ] The number of places: `README.md` and its picture (they speak of the museum that is online, so with the release), `docs/MUSEUM.md`, `docs/DESIGN.md`, `content/film.ts` and that line in `hi.ts` and `bn.ts`, the head of `plan.ts` **–**
- [ ] `/guide`, the list of rooms and the search follow `ZONES` by themselves

**Ways to see it**
- [ ] `tour/stops.ts`: a stop **t**; `world/frames.ts`: a view for photographs; `content/film.ts`: the camera's path; a mason's mark, a beast of the trail, a moment, if it is to have one **–**
- [ ] `aloft/perch.ts` `perchFor`: from where it is seen from above, else the tower **–**
- [ ] `admin/pages/stone/SlotMap.tsx` `ROOMS`: the studio's plan draws only the rooms named there, and one sheet: slots over one another need a second **–**
- [ ] `scripts/look/views.mjs`: a view for the picture checks **–**

## The two rooms of the court (stage 3)

`ring` (the Ambulatory) and `upper` (the Upper Walk), by the list above. What is open waits for the carving.

**The approved plan is the least, not the most.** `tests/unit/stone-least.test.ts` holds the museum against `scripts/architecture/design.mjs`: no
room smaller, lower or narrower at its doors than drawn, no door, stair, balcony, stand or thing to do missing, the courts of later stages with 1.2 m
of rock to every neighbour; and it prints what is still due, by stage. Where stage 3 goes beyond the drawing or differs from it:

| Where | Drawn | Built | Why |
|---|---|---|---|
| Upper Walk | a balcony at fourteen points, the rock between them whole | the same fourteen, carried out into the court; ten folds between them open as bays, four of those with a balcony at their prow; six windows beside the stairs | a gallery over the court and not a tunnel: from 78 % of the walk the court lies open over 20 degrees of the view or more (`stone-walk.test.ts`). None over the map of India and the partners' slab |
| Fourth new stand of the Upper Walk | 168.75° | 174° | it stood before the door of the stair that comes down from the Rim |
| Workshop | a box 36 × 16, 8.6 high, one long skylight | that floor and more, benches of uncut rock along its sides, ceilings from 8.6 to 13 m, a shaft of light over each demonstration | a quarry inside the mountain; the open Quarry beyond its left wall keeps 1.3 m of rock |
| Bazaar | a box 36 × 16, 8.6 high, one long skylight, twelve pillars along the walls | that floor and more: a street between two rows of six slender pillars, a dome 15.6 high over its crossing, niches behind the stands, two slots of light and the eye of the dome | a market street |
| Rotunda | 16.6 high | 18.0 | the dome of today, carried over whole |
| Bridge | piers 2.2 × 1.4 | the same line, width and places; piers 0.84 × 0.68 with brackets, a deck 0.42 thick, pierced parapets | one sees the court through it |
| Upper Walk, its nine free places | plain wall | a procession: nine shrines with haloes, the fifth wider, 4.1 m high and from the floor up, for Vishnu with eight arms; sunk ceilings between the ribs, pale limestone underfoot | the eight gods of Phnom Da and the colossal head stand there |
| Look-out on the Rim | none | a tongue of stone with a prow, 4.6 m wide, carried out from the terrace over the brink of the court (`LOOKOUT`), its prow a balustrade of turned posts; one arrives there | the palace under one's feet, the tower and the fall behind it: from the terrace the brink hid them |
| Kiosk on the Rim | an octagon with a dome | the same, 3.5 m to the top of its posts, an eave on brackets, eight little houses, a drum of petals, a dome of white marble | a landmark from the court |
| Four more places | none | `cloister-e8` and `cloister-w9` in the Ambulatory, `court-n` under the sky, `marble-c1` in the middle of the White Gallery | two Maitreya steles, Jizo and the marble bodhisattva |
| Sanctum | plain walls under a flat ceiling | the same floor and walls, carved: behind the goddess half an open lotus among flames, with makaras at its feet and the face of glory at its crown (`kit/torana.mjs`, drawn for this room; the face is a scan of Rahu), a lord in a niche on either side, fields of climbing creepers between pearls and, in the passage, lotuses standing in water, all in true relief (`leaves.py`, drawn for this room), a frieze of the merry host, twelve coffers and over the middle a ribbed dome, 7.84 m to its lotus; a threshold trodden hollow, soot over the small lamps; the hidden stair carved whole | quiet and dark, but not empty: it is the heart of the tower, and lamps from beside and below must find something to light |
| Sides of the ways behind the court | plain rock | creepers in frames and open lotuses between pilasters, no two alike | nobody passes a wall more closely |
| Tower | 31 m, and 32.9 m to its tip in the drawing of the section | 34.7 to the tip of its gilded finial | the pot and its spire are more than was drawn; a height of 31 is kept in `MONO.h` |
| Rim | an even slope | the same terrace, its flagstones laid in rows, whole in the middle and on the ways, cracked, sunk and gone towards the edges, sand and grit between them; its shoulder goes down in broken beds, with scanned rock faces against every break within 42 m and rubble at their feet | rock, not a cone |
| The upper edges of the great cuts | straight | broken lips: blocks that stand over the edge or have fallen out of it, stones and shrubs beside them (`kit/lip.mjs`) | the masons' work ends where the wild rock begins |
| Light shafts on the slope | an opening | a low carved collar with piers round each, stepping down with the hill | they are seen from the Rim |
| The mountain's colour | the sand's | the rooms' own red stone, bleached on top, dark with varnish down its faces, sand in the hollows; at every cut the crust gives way to the red (`rind` in `kit/skin.mjs`) | the palace is cut out of it, not set into it |
| The whole mountain from outside | the plan's smooth height field | the same heights wherever a wall ends on it; elsewhere weathered: beds with broken faces and worn treads, joints, clefts, buttresses beside the fall (`kit/skin.mjs`), with scree, dry shrubs and grass on it | it is the museum's face from the air |
| The Cleft's walls and floor | a smooth crack | walls the water has hollowed, in true relief where the shoulder passes; sand banked against them and a path of old flagstones lying close, half under it | one passes them a hand away |
| Where a visit begins | at the mouth of the Cleft, x 0, z 122, looking straight in | seven metres back and three to the right, x 3.2, z 129 | path, Cleft, golden wall and dome lie in one line, and the mountain is seen before one is inside it |
| Upper Walk and Nave | rock between them | the Nave's round window opens on the walk, with a frame and a parapet (`WINDOW`) | one looks down the Nave from above |
| White Gallery | bare white marble | borders, two sprays over every arch and flowering plants of coloured stones let into it (`inlay.py`), a creeper, leaves and irises in low relief round its doors and panels and under the vault, six garden plants in the bays of the rotunda (`scroll.py`); all drawn for this museum after Mughal work, from no scan | marble work as at Agra; no scan we may use is fine enough for the nearest look |
| Bays of the Upper Walk | a flat ceiling | ribs across and along each bay, a sunk field in every square of them | the largest bare stone up there |
| Doors | the Cleft's 7 high | 6.4 | the ceiling of the Ambulatory, 6.4 in the drawing too |

**The door of the Ambulatory keeps its secret on purpose.** Coming out of the Cleft one sees the tower fill the opening, but neither its top nor the
sky: those are held back until one steps into the court. It is not a fault of the lintel's height, and is not to be “mended”.

| | `ring` | `upper` |
|---|---|---|
| **Plan**: zone, name, line, arrival | ✓ | ✓ |
| Rooms, doors, stairs, solids, lands | ✓ 14 doors to the court, 5 to rooms, 4 stairs | ✓ balconies, bridge, terrace, 3 stairs |
| `SEES`, `OPENINGS` | ✓ measured on the plain volumes | ✓ |
| Works | ✓ the 15 of the old cloister, and two places for steles | ✓ nine places |
| Benches, signs | ✓ | ✓ |
| Lamps | ✓ 13 | ✓ 8, hanging |
| `AIRS`, `SKIES` | roofed | roofed |
| **Stone**: `scripts/world/rooms/ring.mjs`, `upper.mjs` | ✓ carved | ✓ carved |
| **Light**: bake, probes, collider | open: with the one bake at the end | open |
| `EXPO`, `WHITE`, `CUBES`, `INDOOR` | ✓ first values, to be judged on the carved room | ✓ the same |
| `surfaceAt` | ✓ stone | ✓ stone |
| **Sound**: size and faces, doorways, sky, words | ✓ | ✓ |
| **Words** in three languages | ✓ Hindi and Bengali are drafts | ✓ the same |
| Map, floor button, seal | ✓ | ✓ |
| Home page: words | ✓ | ✓ |
| Home page: picture | open: needs the carved room | open |
| **Ways to see it**: tour, view for photographs | ✓ | ✓ |
| Film | ✓ passes through it | ✓ flies over the bridge |
| Seen from above | ✓ | ✓ |
| Studio's map | ✓ | the Upper Walk, with its nine new stands, is drawn by itself beside the building, for it lies right over the Ambulatory |
| `scripts/look/views.mjs` views | ✓ `ring` | ✓ `upper`, `upperbay`, `upperlord`, `bridge` |

## The northern half (stages 4, 5 and 6)

`src/stone/world/north.ts` holds it, `plan.ts` takes it in; `scripts/world/plain-north.ts` cuts its plain volumes. Shapes, axes, doors and heights are those of the
drawing, and `stone-least.test.ts` has nothing left that is still due. Where it goes beyond the drawing:

| Where | Drawn | Built | Why |
|---|---|---|---|
| Hall of Pillars | 11 m high | the same, and a corbelled dome of nine courses up to 17.6 over its middle | the great thing of the hall, hidden until one stands between the pillars |
| Star Chamber | a dome | eleven courses, ring within ring, up to the eye | |
| Descent, crossing stairs | a pair on every face | 114 flights, flat against their walls and all alike (1.05 m wide, 13 risers of 23 cm, 12 treads of 25 cm): a mirrored pair on every face of tiers 1 to 3, one on every face of tiers 4 and 5. The two faces beside the main flight carry one on tiers 1 and 2 and none below, the two beside the lane of the dive none on tier 5 | a pair needs 8.3 m of wall and the lower faces have 7.5 and 5.9; where a whole flight has no room to end, there is none |
| Descent, sides of the crossing stairs | drawn without them | open towards the well: no kerb and no coping, the face ends in the saw line of the steps. Every tread is a slab 7 cm thick that stands 3.5 cm over its riser, and its course runs on round the whole block, so that each pair is a stepped pyramid. Treads are worn paler than their risers (`shaders.ts`). Walls and copings of their own stand only beside the great stair | as at Chand Baori; with closed sides one saw plain blocks from the terraces instead of the pattern of the steps |
| Descent, steepness of the crossing stairs | the same steep run | 43 degrees on every tier | all alike, as at Chand Baori |
| Descent, lamps | along the edges of the tiers | there, and one on a bracket at each corner where two flights share a landing, one in each angle under a point of the star (not where the stream falls), at the foot of the walls beside the main flight, and two at the foot of each side of the blocks under a corner; 418 in the well in all | the blocks are large, and by night the lamps light them from below |
| The dive | a ledge | a tongue of rock 8 m long in the middle of the ledge, parting the fall, and a lane of deep water under it | from the ledge itself one would strike the tiers |
| Pool | a bed at -20 | the same, with a shelf at -15 all round to stand on | swimmers get out anywhere |
| Dark Room | part of the way to the Colossus | a place of its own (`ante`) with its own name, sound and seal | |
| Quarry | an open wedge | blocks in rows, hollows where blocks were lifted, benches in the rock above | not a bare box |
| Lotus Court | an open wedge | blind arches, small windows above, two trees, benches in the rock | the same |
| Moon courts, Colossus | walls | blind arches and small upper arches | the same |
| Descent, walls beside the great stair | bare | raking walls of its own with a coping, a pier with a bud at every opening to a terrace; on the landings small niches with standing figures, and a creeper with flowers and veined leaves (`stair.py`), drawn for this place, not taken from a scan | one passes them a step away |
| Court of the Moon | outer wall | a pond at night: lilies open, lotuses shut, geese, the moon growing from field to field among its twenty-seven mansions (`pond.py`); drawn for this room, not taken from scans | the friezes of geese and lotuses of old India |

The stands of the northern rooms opened empty and have been filled since; `EMPTY_NORTH` still names them (`cell-1` to `cell-9`, `quarry-1` to `-5`, `dawn-1` to `-3`, `moon-1` to `-3`), and since then `dawn-4` to `-6` on one sill, `moon-4`, `lotus-1`, `frieze-c4` and `-c5` either side of one slab. Of the 201 stands fifteen are free today: six in the Workshop, three on the Rim, one in the Bazaar, five in the Hall of Pillars.
The Hindi and Bengali names and lines of the six new places are drafts. Pictures for the home page need the carved rooms.

## What still takes the ground floor for granted

Right for the museum of today; to be done by the stage that first needs it.

- `engine.ts`: the scenes of the stations stand at `STATION_TOP` above zero, not above `s.y`; which files to load and what to draw goes by distance on the plan alone, so a work one floor up counts as near (costs memory, shows nothing wrong).
- Heights written as numbers: `film.ts` (14, over or under the walls), `zoneIn` (8), `roomAt` (14), the film's exposure (9 to 19), `surfaceAt` (42.5). The Upper Walk lies at 8.2 with eyes near 10, right among them; `zoneIn` asks whether a raised floor is underfoot first, and the sound counts a floor between two places as twenty metres.
- `life.ts`: the pigeons know only the court's paving.
