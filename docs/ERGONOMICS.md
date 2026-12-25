<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/compass.svg" width="32" align="top" alt="">&nbsp; How it feels in the hand

Every input and every answer to it, in the museum of cloth, the museum of clay and here. *Before* is this museum until the pointer was set
free; *now* is what the code does. Constants of the older two are kept unless a reason is given. The columns *Cloth* and *Clay* say how those two were when this was written, on 23 December 2026; since then both have taken over the mark that stays, the ripples, the way round obstacles and the tremor. **Bold** marks what had gone wrong here.
Code: `src/stone/engine/visitor.ts` (hands and head), `walkto.ts` (ring and ripple), `buzz.ts`, `pad.ts`, `src/stone/world/way.ts` (the way), `router.ts`, `router.worker.ts` (begun by `helper.worker.ts`, the one file for all helpers) (a helper off the main thread that looks for it).

## Moving

| What | Cloth | Clay | Stone, before | Stone, now |
|---|---|---|---|---|
| Click or tap on the floor | Walks straight there | Same | **A mouse click took the pointer instead, unless mouse look was switched off; a tap walked. No mark of any kind** | Always |
| Ring on the floor under the pointer | 0.2 to 0.235 m, warm white | Same | **None** | Same ring, colour and speed; tilts with the floor, grows a little with distance |
| Mark of a click | None | None | None | The ring stays at the goal and two ripples run out from it for 1.1 s. New here: the older two have only the ring under the pointer |
| Something in the way | Slides along it, gives up after 0.8 s | Same | Slid along it, gave up after 0.5 s or at an edge | A way is found round moat, plinths, pillars and walls, through doors and on stairs. The 0.8 s rule stays as the last resort, after one new search |
| A place no foot can go | Nothing | Nothing | Nothing | A red cross for 0.9 s, then the walk goes as near as it can |
| Starting and stopping | Eased | Eased | Eased | Eased, and slower round corners |
| What stops the walk | Movement key, thumb stick | Same | Movement key, thumb stick | Those, and a drag, an arrow key, `Space` or `Esc`. In the older two a drag only turns the head |
| Where the head goes on the way | Stays; turns only towards a work | Same | Stayed | Same on a straight walk. Round a corner it turns gently to see the way; not with reduced motion |
| Speed | 1.35, brisk 2.3 m/s | 1.35, brisk 2.6 m/s | 3.1, run 5.9 m/s | Unchanged: the mountain is many times larger than a pavilion. A long walk by click rises to 4.6 m/s |
| Jump, climb, swim, dive | None | None | Yes | Unchanged |

## Looking and pointing

| What | Cloth | Clay | Stone, before | Stone, now |
|---|---|---|---|---|
| The pointer | Free; mouse look on `L` | Same | **Taken by the first click, a dot in the middle, `Esc` to get it back** | Free. No dot. `V`, or the mouse in the bar at the top, holds it for mouse look, and only then |
| Drag to look | 0.0032 rad a pixel, half as much again for a finger | Same | **About 0.0023 on a 900-pixel window, the same for a finger, and a flick carried on after the hand had stopped** | Clay's values and its smoothing (14 a second); *Look speed* in the settings scales them |
| Arrow keys | 1.6 rad/s | Same | 1.7 rad/s | 1.6 rad/s |
| Up and down | 55 degrees | 55 degrees | 83 degrees | 83: the monolith and the colossus are far above one's head |
| Click or drag | 6 pixels apart | Same | 8 for all | 6 for a mouse, 12 for a finger, which is less steady |
| Cursor | Hand over works, arrow elsewhere | Same | Hand over works, open hand elsewhere; **none once the pointer was taken** | Same, with an open hand where there is nothing to click and a closed one while dragging |
| Name of the work under the pointer | Label | Same | The dot's aim | At once, however far off |
| What `E` and the prompt mean | What is near and in front | Same | **What the dot was on** | What the pointer is on, else what is near and in front (3.4 m) |
| Width of view on a tall screen | 62 degrees across, at most 80 upright | At most 96 upright | **Narrower** | Clay's rule |
| Looking closer while walking | None | None | None | Wheel or pinch, up to 2.5 times; a step ends it. The page itself no longer zooms by mistake |

## Works

| What | Cloth | Clay | Stone, before | Stone, now |
|---|---|---|---|---|
| Click on a work | Walks up, turns to it, shows its text | Same | **Opened from wherever one stood** | Walks up, turns to it, opens it. Within reach it opens at once. Reliefs whose model stands elsewhere open from where one is |
| Second click | Opens the deep zoom | Same | Nothing more | Opens it at once, without the rest of the walk |
| Reduced motion | One is simply there | Same | Not needed | Same as clay |
| Demonstrations, games, desks | Walk and open | Same | **Opened from afar** | Walk and open |
| Turning a work in the hand | Drag, wheel, pinch | Same | **No pinch** | Drag, wheel, pinch, keys, buttons |
| Turning by itself until touched | Yes | Yes | No | No, on purpose: the lamp is the thing to play with, and a moving work hides what it shows |

## Touch, gamepad, tremor

| What | Cloth | Clay | Stone, before | Stone, now |
|---|---|---|---|---|
| Thumb stick | Rest zone 0.08 | Same | Same | Same; a tremor where running begins |
| Tremor | None | 28 ms on a passport stamp | **None** | 28 ms on a stamp; shorter ones for a tap on the floor, a place one cannot go, opening a work, a mason's mark, a climb, a hard landing and the water. Touch devices only, never with reduced motion, and it can be switched off. Safari on iPhone has no vibration for web pages |
| Gamepad | None outside a headset | Same | None | Sticks walk and look, A opens, B goes back, X jumps |

## Keys and words

| What | Cloth | Clay | Stone, before | Stone, now |
|---|---|---|---|---|
| `Esc` | Closes what is open | Same | **Also gave the pointer back** | Closes what is open, or stops the walk |
| A key held down | Asks once | Same | **The plan flickered while `M` was held** | Asks once |
| First hint | Drag, W A S D, click a work, H | Same | **Click to look** | Drag, click the floor, W A S D, click a work, H |

## Not done

- The floor's ring is drawn for a mouse only: a finger has nothing to hover with. The older two do the same.
- A click walks only on what can be seen. For another room, the map is quicker.
- In water a click swims straight, without looking for a way.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
