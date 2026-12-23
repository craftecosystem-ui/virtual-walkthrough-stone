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

`groundY`, `walkable`, `zoneAt` and `poolAt` take a height as their last argument, that of the feet or the eyes, and then answer for the floor there. Without it they give the one floor the plan means for the spot. Where two floors lie over one another, always pass it. `floorsAt` lists them all. A floor counts as one's own within 0.9 m (`NEAR`).

`Way` finds a way within a storey on the stone itself; between storeys, and round long galleries, it follows the plan's doors and stairs.

## Before anything is carved

`faults()` (`layout-check.ts`) names rooms that overlap or have less than 1.2 m of rock between them, doors that miss their room or run into another, floors nobody can reach, and stands in the wall, in the wrong room or out of reach. `tests/unit/design-plan.ts` writes the approved plan in this form and `stone-shapes.test.ts` checks and walks it, on rough stone made from the plan alone (`stone-of.ts`).

After carving: `npx tsx scripts/world/roam.mjs` looks at every floor on every level, walks every stair both ways and roams.
