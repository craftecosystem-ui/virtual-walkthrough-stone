# How the palace is made

One plan, `src/stone/world/plan.ts`, says where every wall, pillar, stair, lamp and stand is. The carver, the light, walking,
the map, the film and the studio all read it, so they cannot disagree.

## The route

Canyon → Court of the Monolith (tower, moat, two thin falls) → the sanctum inside the tower → a hall of sixty-four pillars →
a vaulted nave → a white marble gallery → a stepwell under the great fall. A stair climbs to the rim, over the whole palace.

## Stone

- `scripts/world/geometry.mjs` carves the rooms and the mountain. The land beyond is a real survey of canyon country.
- The surfaces are nine scanned stones, laid on at true size from three sides. Scale grows with distance, so a cliff never
  shows a repeating pattern. The shader names one stone, and at most one more over it, for each pixel.
- `npx tsx scripts/world/check.mjs` finds surfaces seen from behind and names the line that made them.

## Light

- **While walking**, bounced light is read from a trace made beforehand (`scripts/world/bake.mjs`, 64 rays from every
  point). Sky, day sun, evening sun and lamps are kept apart, so the hour can change at once. Direct sun has one shadow
  map per hour. The mountain casts into it too, or sun leaks in above thin ceilings.
- **The photograph** (`src/stone/engine/photo.ts`) is ray traced live: light, reflections and the sun's true width, from
  where the visitor stands. The light alone is smoothed, within one plane at a time, so carving stays sharp.
- Walking is not real-time ray tracing, and should not be described as such.

## Sculpture

Each scan has three files: far, near and full. Full keeps every triangle of the file
that was downloaded. A piece opened under the lamp gets the full one, except on the Light setting, which stays with the near
one. After changing models run
`node src/stone/content/measure.mjs`.

## Things that move

Everything that is not stored in the bake goes through `src/stone/engine/live.ts`: the five demonstrations
(`src/stone/making`), and what lies on the games' tables and the Bazaar's counter (`src/stone/games/props.ts`). Each is
fetched when its room comes near and lit by the light traced at its own spot. Only the workshop's own pieces stand on the
counter; a museum's scan never does.

A piece that ends in a point or an uneven break stands in a bronze cup (`mount` in `collection.ts`).

## Picture settings

| | Light | Fine | Full |
|---|---|---|---|
| Stone textures | 512 | 1024 | 2048 |
| Edge smoothing | off | 2 samples | 4 samples |
| Full-detail sculpture | no | yes | yes |
| Photograph | saves the view | 48 passes | 96 passes |

## Rebuilding

```bash
node --max-old-space-size=9000 scripts/world/bake.mjs --rays 64   # about 3½ minutes on 8 threads; 16 rays for a look
node scripts/world/scatter.mjs <folder of downloaded glTFs>       # boulders and plants; run after every bake
node scripts/look/shoot.mjs <folder> [court,nave]                 # pictures from fixed places, with frame times
node scripts/look/compile.mjs                                     # shader compile times: most of the wait on Windows
```
