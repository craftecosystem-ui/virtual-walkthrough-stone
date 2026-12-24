# Picture quality

What the picture must be, and why. For measuring and fixing speed use the skill **walkthrough-performance**, which is kept beside this one.
It has the tools and a list of fixes.

`stone:` has the best picture. Its renderer is `stone:src/stone/engine/engine.ts`, its lens `stone:src/stone/engine/post.ts` and its
materials `stone:src/stone/engine/shaders.ts`. `cloth:` and `clay:` use React Three Fiber.

## Rules that must not be broken

1. **Every frame is whole.** Never blend old frames into new ones. Stone tried it, and turning works left trails. It was removed.
2. **Never draw below one canvas pixel for each page point.** Clay's Low setting goes down to 0.75 and looks soft. Do not copy that.
3. **A quality the visitor chose is never lowered.** Only Auto may adapt.
4. **A work in the hand is always drawn whole**, at full size and in steady light.
5. **4× edge smoothing** on Medium and up. Stone's Low uses 2.
6. **Shadows and fades have no noise.** Noise crawls when the view moves.
7. **The whole scan stands near the visitor.** A lighter copy may stand only where nobody can tell them apart.
8. **Everything needed is downloaded on the loading screen.** Nothing pops in on the way.
9. **Never trade quality for speed in silence.** If something must give way, ask the owner and show both pictures.
10. **A broken shader fails the check.** It must not give a dark picture and a green tick.

## Stone's quality settings

Read `TIERS` in `stone:src/stone/engine/engine.ts`. These are the values on `main` when this was written.

| | Low | Medium | High and Ultra |
|---|---|---|---|
| Most canvas pixels a page point | 1 | 1.25 | 2 |
| Sun shadow map | 2048 | 4096 | 4096 |
| Reflection probe, a side | 64 | 128 | 256 |
| Mirror on water, share of full size | none | 0.5 | 0.75 |
| Near model within, metres | 9 | 26 | 40 |
| Whole scan within, metres | none | 7 | 14 |
| Edge samples | 2 | 4 | 4 |

- The menu shows Auto, Low, Medium, High and Ultra: `stone:src/stone/ui/Menus.tsx`.
- **Ultra is High held at full size.** Auto picks a setting from the device. See `gradeOf` in `stone:src/stone/ui/prefs.ts`.
- Auto may lower only the canvas size, and never below rule 2. It takes the median of 50 frames. Over 21 ms it makes the canvas 12 % smaller. Under
  17.8 ms it makes it 8 % larger. It does nothing while a work is in the hand. See `pace()`.
- Clay has four settings, up to 2 pixels a point on Ultra: `clay:src/museum/config/quality.ts`. Changing setting in the middle of a visit freezes the
  page, so clay saves its automatic choice for the next visit.

## Smooth edges and still shadows

- Draw into a half-float target with 4 samples, then grade.
- Soften shadow edges with a fixed tent filter. Stone reads 9 places to cover 25. It does not rotate the pattern.
- Read contact shading at the centre of depth pixels. Half a pixel off made upright stripes on slanted walls.
- Grain, if any, stands still. Stone uses 0.006, only against banding in smooth gradients.
- `stone:scripts/look/hand.mjs` turns works and compares the moving picture with the still one. Run it after every change here.

## Scans

### Get the largest pictures

A scan is a mesh and its pictures. The pictures carry most of what the eye sees up close.

- The public scan library used for stone offers several downloads. The `glb` is a cut-down copy. **Its pictures are 1024 pixels.**
- The `gltf` archive holds the pictures as uploaded. In the archives opened so far they were 4096 to 8192 pixels.
- **Always take the `gltf` archive.** Print the size of every picture before you go on.
- `stone:scripts/pieces/fetch/download.mjs` asks for the `gltf`, which is a zip.
- The scripts after it read `.glb`. How to repack: part C of `start.md`.
- Stone learned it late: 145 of its first 146 whole models had 1024 pixel pictures, and every one had to be fetched and built again. Now 154 of 186 have 4096.

Some scans are uploaded with small pictures. Then no download helps. Choose another scan, or show the work smaller and further away.

### Three copies of each work

| Copy | Triangles in stone, middle value | Picture | Made by |
|---|---|---|---|
| `.far.glb` | 10,000 | 512 | `stone:scripts/pieces/reduce.mjs`, then `stone:scripts/pieces/finish.mjs` |
| `.glb` near | 120,000 | 2048 | the same |
| `.full.glb` | 237,000, the largest 3.3 million | as downloaded | `stone:scripts/pieces/full.mjs` |

- Full keeps every triangle and the pictures untouched.
- Swap copies only when the new one is parsed, its pictures are on the graphics chip and its shader is built.
- Fade between them with a still pattern. Use a wider distance for leaving than for coming, so they do not flip back and forth.
- 186 works weigh 1,054 MB whole, 312 MB near and 33 MB far, and 86 MB for the steps in between. They come room by room, ahead of the visitor; the loading screen waits only for what is seen first. The bar moves by weight.
- With larger pictures the whole files grow a lot. Compress to a graphics format (KTX2, which none of the three uses yet) or load the whole copy only for the nearest works. Measure
  graphics memory on a laptop first.

### Checks for every scan

- Size: set the true height. Never leave the scanner's units.
- Facing: `stone:scripts/pieces/views.mjs` draws front, side and top. Look at them.
- Winding: `stone:scripts/pieces/winding.mjs` fails a model that is inside out. One was invisible from the front.
- Rubbish: scale boards, floor patches and rods are cut away with `stone:scripts/pieces/trim.mjs`.

## Metal, glass, glaze and cloth: change the pipeline and the shader first

**Stone cannot show metal in a scanned work.** Right for stone, wrong for bronze, brass, silver, glass and glaze. These must change together:

| Where | What it does now |
|---|---|
| `stone:scripts/pieces/reduce.mjs` | throws away the metal and roughness picture and the shine extensions |
| `stone:scripts/pieces/finish.mjs` | sets every metallic value to 0 |
| `stone:scripts/pieces/full.mjs` | keeps roughness, which the lighter copies lost. The shine would jump when copies swap |
| `PIECE_FS` in `stone:src/stone/engine/shaders.ts` | no metal input. Reflection fixed at 4 %. Lays the grain of stone over works |
| work materials in `stone:src/stone/engine/engine.ts` | passes on colour, normal and roughness only |
| `stone:src/stone/xr/ar.ts`, `stone:src/stone/market/stage.ts` | metal off in AR and in the shop |

A working start exists: `kM` in `stone:src/stone/making/core.ts` is bare metal in the demonstrations, whose reflection takes the metal's colour.

For a museum of metal:

1. Keep `metallicFactor` and `metallicRoughnessTexture` in all three scripts. Give `PIECE_FS` a metal value and picture. Metal has no diffuse colour, and
   its reflection has the metal's colour. Switch the stone grain off.
2. Most scans of metal have no metal data. The scanner paints reflections into the colour picture instead. Make a small table by hand: work,
   alloy, metallic, roughness, patina. Mark it as our own estimate.
3. Raw metal has metallic 1 and a coloured reflection. Patina, verdigris, soot and lacquer have metallic 0. Mix them with a mask: hollows hold patina, edges are rubbed bright.
4. Metal shows only what it reflects. Stone has one reflection cube a room, in some rooms none: `CUBES` in `engine.ts`, 256 a side on High. For metal, cubes near the stands
   **must be written**. Try 512 for polished work, and measure memory first. The "probes" in the bake are soft light, not reflections.
5. Put large soft light shapes in the room for metal to mirror: a skylight, a pale wall, a window. A small lamp gives only a white dot.
6. Fine bright edges sparkle when the view moves. Widen roughness where the normal changes fast within a pixel. Then run `hand.mjs`.
7. Hammer marks, chasing and engraving live in the normal picture. Do not shrink it. Take the archive.
8. Baked light per corner still works for shade in hollows. It must dim the reflection too, or hollows glow.

For cloth start from `cloth:src/museum/exhibits/Artwork.tsx` and `stone:src/stone/engine/cloth.ts`. For glazed or burnished clay see `clay:src/museum/materials/sourcedFinish.ts`.

## Light

- Bake bounced light into the building: `stone:scripts/world/bake.mjs`. Keep sky, day sun, evening sun and lamps apart, so the hour can change at once.
- Bake shade and light into each work too: `stone:scripts/pieces/light.mjs`.
- One shadow map for each sun, drawn once.
- Dark rooms and bright courts need an eye that adapts: `EXPO` for each room and hour. Hold it still while a work is in the hand.
- Light works from the side. Flat light from the front hides carving, chasing and weave.
- Look at every work in every hour. In stone, works under arches were too dark for a long time.
- Fewer and quieter lamps look richer than many.

## Colour

Use a film curve that turns strong light pale instead of neon. Stone uses AgX with bloom at 0.05 and a light vignette. Set a white point for each room.

## What looks cartoonish, and the cure

| Looks false because | Cure | Seen in |
|---|---|---|
| One flat colour on a wall | Scanned surfaces at true size, from three sides, with slip and tile variation | stone |
| A texture that repeats | Let its scale grow with distance | stone |
| Everything is clean | Streaks under ledges, stains, worn edges, dust in hollows | stone |
| Gold is yellow paint | Gold only in hollows, worn off the edges, with real reflection | stone |
| Things float | Contact shadow, and a real mount or base | stone |
| Things are too small or too large | True height on every work, a person's eye at 1.62 to 1.66 m | all |
| Perfect corners | A small bevel, a chip, a joint | clay, stone |
| Neon light and strong bloom | Film curve, bloom at 0.05, quieter lamps | stone |
| Drawn ornament | Take relief from real scans: `stone:scripts/world/reliefs.mjs` | stone |
| Simple shapes standing in for works | Use a scan or a photograph, or leave the place empty and say so | cloth, clay |
| Everything is still | Dust in a beam, water, birds, cloth, a flame. Quiet, and off with reduced motion | all |

## Shaders and the first start

- Write each texture look-up once, outside the branches. Inside branches it is compiled many times, and Windows visitors wait.
- `stone:scripts/look/compile.mjs` measures compile time. `.github/workflows/start.yml` in stone times the start on Windows.
- Build every shader behind the loading screen: `clay:src/museum/effects/Precompile.tsx`.
- Draw only the rooms that can be seen through a doorway. In stone this took the court from 41 to 27 ms.

## Prove it

1. `stone:scripts/look/shoot.mjs` for fixed places. **Open the pictures and look at them.**
2. `hand.mjs` for works in motion, `trace.mjs` for blinks, `cost.mjs` for what each part costs.
3. Put the new picture beside the same view of the last museum. Ask somebody which looks real.
4. Try a laptop with weak built-in graphics. That is what the owner has.
