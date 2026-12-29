<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/pen-tool.svg" width="32" align="top" alt="">&nbsp; How the palace is made

One plan, `src/stone/world/plan.ts`, says where every wall, pillar, stair, lamp and stand is. The carver, the light, walking,
the map, the film and the studio all read it, so they cannot disagree.

## The route

Canyon → the Ambulatory, a gallery bent all round the court → Court of the Monolith (tower, moat, two thin falls), with the sanctum inside the tower. From the
Ambulatory: the vaulted nave and the Workshop to the east, the white marble gallery and the Bazaar to the west, and a round hall of sixty-four pillars to the north, between two moon-shaped garden courts. The Quarry joins the Nave and the Workshop, the Lotus Court the Bazaar and the White Gallery. Four turning stairs
lead to the Upper Walk over it, with a bridge to the tower. Beyond the hall a stepwell lies
under the great fall, with the Star Chamber and nine cells on its west side and the crescent of the Gallery of Reliefs on its east, which leads through the Dark Room to the Colossus. Each room has a second way out: ten loops, no dead end. Two
turning stairs climb from the Upper Walk to the rim, over the whole palace. The twenty-one places with their sizes are in [MUSEUM.md](MUSEUM.md#the-building).

## Stone

- `scripts/world/geometry.mjs` carves the rooms and the mountain: a file for each room in `rooms/`, over the mouldings, arches, pillars and stones all rooms share in `kit/`. The great panels and the colossus take their forms from scans in the collection (`reliefs.mjs`, `reliefs.py`, `colossus.mjs`). The land beyond is a real survey of canyon country.
- The surfaces are nine scanned stones, laid on at true size from three sides. Scale grows with distance, so a cliff never
  shows a repeating pattern. The shader names one stone, and at most one more over it, for each pixel.
- `npx tsx scripts/world/check.mjs` finds surfaces seen from behind and names the line that made them.

## Light

- **While walking**, bounced light is read from a trace made beforehand (`scripts/world/bake.mjs`, 64 rays from every
  point). Sky, day sun, evening sun and lamps are kept apart, so the hour can change at once. Direct sun has one shadow
  map for each sun. The mountain casts into it too, or sun leaks in above thin ceilings.
- **The photograph** (`src/stone/engine/photo.ts`) is ray traced live: light, reflections and the sun's true width, from
  where the visitor stands. The light alone is smoothed, within one plane at a time, so carving stays sharp.
- **The night** has a moon nine degrees wide, drawn with the sky where the night's shadows say it stands (`src/stone/engine/moon.ts`). **The storm** draws its rain, puddles and lightning live over the stored light (`rain.ts`).
- Walking is not real-time ray tracing, and should not be described as such.

## Sculpture

Each scan has three files: far, near and full. Full keeps every triangle of the file that was downloaded, and its own textures, up to 4096 px. They
come with their rooms, ahead of the visitor: the far files once a room's stone and light are there, the near ones after these of all rooms (`ahead.ts`, `rooms.ts`). On Low, and with the browser's data saver, near files come as one walks. The full file comes when one walks near or opens the piece, except on Low, which stays with the near one. After changing models run
`node src/stone/content/measure.mjs`. How a scan becomes these files: [CONTENT_CAPTURE.md](CONTENT_CAPTURE.md#5-through-the-scripts).

## Things that move

Everything that is not stored in the bake goes through `src/stone/engine/live.ts`: the six demonstrations
(`src/stone/making`), and what lies on the games' tables and the Bazaar's counter (`src/stone/games/props.ts`). Each is
fetched when its room comes near and lit by the light traced at its own spot. Only the workshop's own pieces stand on the
counter; a museum's scan never does.

A piece that ends in a point or an uneven break stands in a bronze cup (`mount` in `collection.ts`).

## Picture settings

| | Low | Medium | High and Ultra |
|---|---|---|---|
| Stone textures | 512 | 1024 | 2048 |
| Edge smoothing | 2 samples | 4 samples | 4 samples |
| Full-detail sculpture | no | yes | yes |
| Photograph | saves the view | 48 passes | 96 passes |

*Auto* picks one of the three and lets the resolution follow the frame time; a level the visitor picks is drawn as picked. Every frame is drawn
whole: earlier frames are never blended in. The rest of the settings are in [MUSEUM.md](MUSEUM.md#light-and-graphics).

## Rebuilding

```bash
node --max-old-space-size=9000 scripts/world/bake.mjs --rays 64   # about 3½ minutes on 8 threads; 16 rays for a look
node scripts/world/scatter.mjs <folder of downloaded glTFs>       # boulders and plants; run after every bake
node scripts/look/shoot.mjs <folder> [court,nave]                 # pictures from fixed places, with frame times
node scripts/look/compile.mjs                                     # shader compile times: most of the wait on Windows
npx tsx scripts/look/stair-cost.mjs low "<x/y/z/x/y/z:day>" 5     # what each rule of the stone's colouring costs in the Descent, on a real graphics card
npx tsx scripts/look/empty.mjs                                    # does any stand show empty when one comes near?
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
