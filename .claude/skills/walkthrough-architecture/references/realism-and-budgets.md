# Realism, and what an ordinary laptop can draw

## What makes a room look drawn, and the cure

| It looks drawn because | Do this |
|---|---|
| light is stored at corners of triangles: streaks, patches, no dark line where wall meets floor | **light per texel**: light maps at 5 cm where a hand could touch, 10 cm to the top of a door, 25 cm above. Keep sky, sun bounces and lamps apart so that the hour can change; keep the sun a live shadow; keep the main direction of light, or relief goes flat |
| edges are sharp as paper | round every free edge: 6 to 20 mm in stone, 1 to 3 in metal and planed wood. More at hand height and on steps. Chips and dents by place, not by object |
| planes are perfect | 2 to 5 mm of unevenness over half a metre for hand work |
| one texture repeats | true size, laid from three sides; a second scan mixed in by slow noise; dirt, damp, soot and polish from occlusion, height and where people walk |
| identical things stand side by side | six to eight variants, dealt so that neighbours differ; no mirrored pairs |
| gold or dark outlines | none. Gold only where a real building would have it, worn and broken. Edges are shown by light |
| relief is painted on | geometry near; height and normal maps made from the same mesh further off, dissolving from one to the other |
| things float | contact shadow: it comes with fine light maps |
| colours are clean | take them from scans and photographs of the real material, in neutral light |

Say for each surface: material, how it was worked, joints or none, how it has aged. Built work has joints; cut rock and cast metal have none.

Sources for ornament: scans under CC0 or CC BY 4.0 only, credited. Works shown by permission only are never a source.

**One real room first.** Take the most typical room to its final look before the others are carved, and put it beside a photograph of a real one. If it does not hold there, more rooms will not help.

## Budgets

For an integrated laptop chip, from what was measured or decided in stone. A new museum may do better, not worse.

| | Budget |
|---|---|
| Triangles drawn from any one place | 1.1 million at most; stone's first plan had 1.6 |
| Triangles of a room, without close carving | 50,000 to 250,000; a great court 400,000 |
| Light maps | about 37 million texels for 167,000 m² of surface at the sizes above; two compressed textures, some 100 MB of graphics memory if all were loaded, 70 for one view. 7 cm in place of 5 saves four tenths |
| Texture reads | WebGL 2 promises 16 textures in a shader. Count before adding |
| Download before one can walk | the first room only; the rest while one walks |
| Bake | free public runners have 4 cores and 16 GB, and 6 hours a job. Split by room |

These light-map figures are estimates made for stone's second plan. Floors, walls and ceilings are only a third to two thirds of the surface: pillars, steps and arches are the rest, and were forgotten in the first count. Replace them when they have been measured.

**The plan is the best way to save.** Curves, screens, turns and low rooms that hold back views also keep triangles from being drawn. For every place list the rooms that can be in sight, add them up, and mend the plan where the sum is worst. Give large courts a light version for
when they are only seen through a door.

## Proving it

- Count, do not guess: triangles by room and by view, bytes, frame times on the slowest machine the owner uses.
- Same places, before and after, side by side. A stage that looks worse anywhere is not finished.
- A robot walks for hours; every link, work and thing to do is opened once.
