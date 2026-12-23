# Drawing the plan, the sections and the map

All from the data. `draw-lib.mjs`: `view(k, x, y)` turns metres into drawing units; the rest return SVG text; `save` writes SVG and PNG. PNG needs `sharp` in the project the command is run in.

## Plan

In this order, from the bottom:

1. Paper, warm and light. For a building in the ground, contours of the land, faded out by a blurred mask.
2. **Poché**: `poche(outlines, k)`. Everything not hollow is dark at the wall and lighter away from it. This one thing makes a plan look like architecture.
3. Floors: roofed a shade darker than open to the sky.
4. Floor patterns, thin and pale, which follow each room's own figure: rings in rings, courses along long rooms. Never one grid over all.
5. Water, trees, steps. Lines closer together further down.
6. Shadows on open floors only: `shade` for walls, `cast` for things that stand. Light from the upper left, all one length for one height.
7. What is cut, in solid ink: pillars, tower, screens. What is overhead: dashed.
8. Stands small, today's filled and new ones open.
9. Walls in ink, broken at doors.
10. The construction figure, very thin, one colour.
11. Names. Capitals, letterspaced, along the room: `arcText` for curved ones. A `halo` clears the pattern behind letters.

One accent colour, for the figure, light from above and what the key explains. Title, scale bar, north, key, section marks in the margin.

## Sections

Cut where the idea shows: along the main line, and across the highest and the deepest places. Fill what is cut as in the plan. Draw what stands beyond in light tones, farthest first. Heights at the side in metres; people
in several places, always at 1.7 m, because without them nobody can read the size. Draw each sun as a line **at the angle it has in that plane**, tan(plane angle) = tan(height) / cos(direction − plane), and see where it lands. If the section steps
sideways, mark the step and say so.

## Look, then draw again

Open the whole picture, then crops at reading size, one for each quarter. Usual faults:

- names over water, stairs, pillars or trees; a caption under a section mark; a last number touching the frame
- the halo of one curved letter eating the one before: draw all halos first, then all letters (`arcText` does)
- letters under 11 units at the size it will be seen; dark names on dark rock: bring them out with a thin leader line
- something in the key that cannot be found in the drawing
- a turned stair with no door; a far wall that rises above the ground it is cut from
- a large empty strip: use it for the upper floor, or make the sheet smaller

Then ask of the whole: is the idea visible in three seconds with the names covered?

## The map in the museum

A map is not a small plan. It has one job, *where am I and what is near*, and it is on screen all the time.

- Same data, other drawing: rooms as light shapes with one strong outline, the rest a quiet hatch. Water, stairs and the two or three things one navigates by. No floor patterns.
- The figure must survive at 200 pixels. If at that size it is a cluster of boxes, the plan is weak, not the map.
- Names along their rooms, in the museum's own letter; short names for the small size; all languages tried, since some are half as long again.
- Works as soft dots, things to do in a second shape, the visitor in the accent colour with a cone of view. Shape as well as colour, for those who do not see the difference.
- One drawing for each level, and the level changes when the visitor does. Show stairs on both.
- Nothing in the drawing changes while one walks; only the visitor's mark moves. That keeps it free.
- North up on the whole map; turning with the visitor on the round one.
- Every room is a button with a name read aloud, reachable by keyboard.
- The map also makes the home page, the printed guide and the share card. Draw it once, as SVG.
