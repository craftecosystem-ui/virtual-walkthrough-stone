---
name: walkthrough-architecture
description: Design the architecture, plan, sections, route and map of a virtual walkthrough (a 3D museum, gallery, pavilion or showroom of a craft) before anything is modelled, so that each one is better than the last. Use it when starting a walkthrough for a new craft (metal, textiles, wood, glass, paper …); when an existing one feels simple, boxy, like rooms on a corridor, or worse than an earlier one as a building; when rooms are added, moved or reshaped; and whenever someone asks for a floor plan, layout, section, route or map of such a space. Gives a method from the craft's own building tradition to one plan idea, checks and a scorecard in numbers, scripts that test and draw a plan, and the realism rules and budgets a plan has to respect.
---

# The architecture of a walkthrough

A walkthrough is remembered as a building. The clay pavilion was praised for its map before its pots; the first stone museum had better
rooms and a simpler plan, and was felt to be the lesser building. The aim here is one strong idea in which **plan, section and route are the same thing**,
proved in numbers and in drawings before anything is modelled.

What to hand over: the idea in one paragraph, a plan, two sections, a map, a scorecard, a cost table, a table of everything kept, an order of building,
and a short list of questions for the owner. Then stop, and let the owner see the drawings.

## Before you draw

1. Read the brief for what must stay. In an existing walkthrough that is **every** room, work, game, station, link and light. List them first; the list becomes the kept-table.
2. Read the code that already knows the plan (`plan.ts`, `layout.ts` or alike) and count: rooms, stands, triangles by room, download. Score the last two walkthroughs with the scripts here, so there is something to beat.
3. Stand in the present one, or look at its pictures. Write down what one remembers and what one does not.

## The method

### 1. From the craft to one idea

Look for the idea in how the craft **makes** and in how its people **build**, not in how its objects look. Ask, and answer in a line each:

- What does the making do to matter: take away, pour, cross, turn, fold, beat, join?
- Which one tool, pit, loom, kiln or yard does everything else stand round?
- Which buildings did this craft raise, or need? What is their plan, their section, the way one walks them?
- What pair of opposites lives in it: up and down, hot and cold, front and back of a cloth?

Write three ideas, each in one sentence with a verb and a figure one can draw with a compass. Keep the one for which plan, section and walk
all follow from the same sentence. *Stone: one star cut twice, up round a tower and down to water.* Reject an idea that is only a shape seen from
above (a pot, a peacock): nobody walking will ever know.

### 2. Precedents, checked

Find six to fifteen real buildings. Open each page; claim only what it says; keep the link beside the claim, and a list of tempting things the page did *not* say.
Take principles (a star is a turned square; one tank on the shrine's line), never a whole building. See `references/method.md`.

### 3. Plan, section and route at once

Fix the centres and the figure first. Then draw the walk as one line with a loop in it, and hang rooms on it. For every step of the walk write: what is seen,
what is **held back**, what the ceiling does, where the light comes from, which way the body turns.

- **Loops.** Every room has two ways out, unless it is an alcove one can see the back of. A guided walk never doubles back.
- **Held back and released.** Each great thing is hidden until its own threshold: by a curve, a screen, a turn, a low dark room. Never show the finale from the door. Give one long view as a reward, not five by accident.
- **Up and down.** At least three levels, joined by more than one stair, one of them looking down on where one has been.
- **Low before high, dark before bright, narrow before wide.** Change at least two at every door.
- **Few right angles on purpose.** Vary the shape of rooms by what is in them. One long straight room is strong when the rest is not.
- **Real light.** Take the sun's directions the museum uses and draw them in section. Rooms face the light they are named for.
- **Works.** Give every work a wall or a middle, room to walk round it, and nothing else in the frame behind it. Leave a fifth more stands than there are works.

### 4. Numbers before drawings

Write the plan as data: outlines, doors, stands, route. Its form is at the top of `scripts/plan-lib.mjs`; `scripts/example-metal.mjs` is a small whole one.

```bash
node <skill>/scripts/plan.mjs my-plan.mjs --out plan-out --against last-plan.mjs   # tests, scorecard, a working plan and a map
```

It fails when rooms overlap or the wall between them is too thin, a door does not arrive or runs through a third room, a room cannot be reached or is a dead end, a stand touches a wall or a
door, or the walk leaves the floor. Mend until it says *The plan holds*. Then add this museum's own tests: rock or roof overhead, headroom, stairs (rise 0.18 m or less, or the body's step), suns, jumps, sizes of maps and screens.

### 5. The scorecard, and it must be beaten

| | Clay | Stone, first | Stone, second plan | A new one should have |
|---|---:|---:|---:|---|
| Named spaces | 14 | 13 | 21 | 12 to 21 |
| Walk through all of it, m | 239 | 861 | 1,654 | what the collection fills, no more |
| Loops | 7 | 0 | 10 | 8 or more |
| Dead ends | 4 | 8 | 0 | 0 |
| Levels one walks on | 1, others ridden to | 2 | 4 | 3 or more |
| Distinct shapes of room | 7 | 5 | 14 | 8 or more |
| Longest view, m | 87 | 183 | 146 | one, meant |
| Usual longest view from a spot, m | 41 | 104 | 74 | well under half the building |
| Curved share of the walls | 66 % | 19 % | 61 % | by the idea; if low, say why |
| Walls on the two main axes | 12 % | 81 % | 11 % | under 40 %, or say why |
| Stands per named space | 2.7 | 12.4 | 9.0 | 3 to 10 |

Bigger is not better by itself: floor and length only count when each stretch has something of its own. A craft whose buildings are square (a weaver's street, a haveli) may lose on curves and should then
win on loops, levels and views held back. **The numbers catch a poor plan; they do not prove a good one.** That is the drawings' work.

### 6. Drawings that are worth looking at

Working sheets come from `plan.mjs`. The final sheets deserve a script of their own on `scripts/draw-lib.mjs`: plan with poché, two sections with people and
suns, old and new at one scale, and the map. Draw from the data, never by hand beside it. **Open each picture, whole and in crops at reading size, and draw again** until nothing
collides and it could hang on a wall. `references/drawing.md` has the recipes, and what went wrong the first time.

### 7. The map in the museum

The map is the plan the visitor keeps. Draw it from the same data, as an object in itself: `references/drawing.md`, last part. Test: with the names hidden, can somebody tell which walkthrough it is, and point to where they stand?

### 8. Cost, before anybody promises

Estimate triangles by room from what the same parts cost now, then add up **what is seen from each place**. The worst view must be lighter than the last museum's worst. List every place in the
code that assumes the old shape. Budgets and realism rules: `references/realism-and-budgets.md`. Say which figures were counted and which are estimates.

### 9. Order of building

Stages that each leave a whole museum. **Test the half-built plans with the same script**: rooms that wait must still fit beside rooms that are done. (Stone's first order failed this:
its new hall would have cut into the old well.) Most visible gain first. Each stage is complete only with its light, walking, map, film, words, links and pictures.

## One source

One file holds the plan. Geometry, walking, doors, light, stands, film, map, words and the studio all read it. When a number is typed a second time anywhere, it will be wrong within a month.
Give it outlines and levels from the first day, not rectangles and one floor: adding them later was the largest single cost in stone. Names of rooms, stands and stations are for ever: links, printed labels and visitors' stamps
hang on them. Move the thing, keep the name.

## What went wrong before

- **All rooms rectangles on two axes.** Each room was good, and the whole was a corridor.
- **Doors as the only link.** No window, balcony, screen or bridge between rooms; one never saw where one had been.
- **Eight dead ends in thirteen places.** One walked every long room twice.
- **Everything visible at once.** Straight views of 183 m gave the end away and made the computer draw 1.6 million triangles.
- **A great figure in a court the evening sun could not reach.** Nobody had drawn the sun in the section; its lowest ten metres were always in shade.
- **Light stored at corners of triangles.** Streaks and soft patches, however good the plan.
- **Gold lines round every arch, one texture everywhere, exact copies side by side.** This is what people mean by *cartoonish*.
- **Room numbers typed into shaders, water and film.** The plan could not be changed without breaking them.

## References

- `references/method.md`: finding the idea, checking precedents, writing the walk, a worked craft
- `references/drawing.md`: plan, sections and map as drawings; checks at reading size
- `references/realism-and-budgets.md`: light, edges, stone and metal, budgets for an integrated laptop chip
- `scripts/`: `plan-lib.mjs` (geometry, tests, score), `draw-lib.mjs` (drawing), `plan.mjs` (the command), `example-metal.mjs`
