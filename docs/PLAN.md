# Writing a plan

The museum's plan is data: `LAYOUT` in `src/stone/world/plan.ts`. `lay()` (`layout.ts`) turns it into the functions everything walks by; the map, the studio, the robots and the tests read the same data.

| Part | What it says |
|---|---|
| `rooms` | An outline, its zone, floor height `y` (a number or by place), ceiling `h` (none: open sky). `level` for a floor over others, `within` for a room that stands in another's open air |
| `doors` | The rooms `a` and `b`, the middle of the door at each wall (`p`, `q`) and a width. Any angle. Two heights `y` make it a slope or a bridge |
| `stairs` | A turning stair: middle, radius, the two floors, and the compass direction one enters and leaves by. Its doors, turns and the hole in the floor above follow by themselves |
| `solids` | What nobody walks through: pillars, pools, plinths; `in` names the rooms and doors it stands in, `but` the ways through it |
| `meets` | Rooms that run into one another without a door |
| `lands` | Whose ground a spot is, rock included; the first that holds it |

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

After carving: `npx tsx scripts/world/roam.mjs` looks at every floor on every level, walks every stair both ways and roams.

## A new room: what it needs

The stage that lays the ring and the walk above it adds the zones `ring` and `upper`. For each new room, in this order. **T**: TypeScript stops you if it is missing. **t**: a test does. **–**: nothing does, and the room is quietly wrong.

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
- [ ] nothing for the bake: `scripts/world/stones.mjs` takes every room from the plan, plain at first (outline, floors, stairs, openings). To carve it: its walls, floor, ceiling and lamps in `scripts/world/geometry.mjs`, then `npx tsx scripts/world/stones.mjs --carved <room>`, which remembers the outline the carving was made for. A room whose outline or doors change later goes back to plain until it is carved again and that is said **–**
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
- [ ] Map: a name lands by itself; by hand in `AT` of `plan2d.ts` if something stands in the middle **t** (names that overlap). A new `level` makes a new sheet, which the map shows to whoever stands on it; there is no button yet to look at another floor, and it needs one, with the floors' names in three languages
- [ ] `ui/seals.ts`: a seal for the passport **t**, and the number of seals in `docs/MUSEUM.md`
- [ ] Home page (`app/page.tsx`): its words in `TEXT` **–**, and a real picture taken by `docs/tools/capture-landing.mjs`, which writes `captured.json` **–**
- [ ] “Thirteen places”: `README.md` and its picture, `docs/MUSEUM.md`, `docs/DESIGN.md`, `content/film.ts` and that line in `hi.ts` and `bn.ts`, the head of `plan.ts` **–**
- [ ] `/guide`, the list of rooms and the search follow `ZONES` by themselves

**Ways to see it**
- [ ] `tour/stops.ts`: a stop **t**; `world/frames.ts`: a view for photographs; `content/film.ts`: the camera's path; a mason's mark, a beast of the trail, a moment, if it is to have one **–**
- [ ] `aloft/perch.ts` `perchFor`: from where it is seen from above, else the tower **–**
- [ ] `admin/pages/stone/SlotMap.tsx` `ROOMS`: the studio's plan draws only the rooms named there, and one sheet: slots over one another need a second **–**
- [ ] `scripts/look/views.mjs`: a view for the picture checks **–**

## What still takes the ground floor for granted

Right for the museum of today; to be done by the stage that first needs it.

- `engine.ts`: the scenes of the stations stand at `STATION_TOP` above zero, not above `s.y`; which files to load and what to draw goes by distance on the plan alone, so a work one floor up counts as near (costs memory, shows nothing wrong).
- `ui/sound.ts` (the nearest demonstration) and `gap()` in `sound/index.ts` measure on the plan alone: a sound one floor down is as loud as beside one.
- Heights written as numbers: `film.ts` (14, over or under the walls), `zoneIn` (8), `roomAt` (14), the film's exposure (9 to 19), `surfaceAt` (42.5). The Upper Walk of the approved plan lies at 8.2 with eyes near 10, right among them (`zoneIn` already asks whether a raised floor is underfoot first).
- `life.ts`: the pigeons know only the court's paving.
