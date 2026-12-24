# Controls and feedback

How the museum answers a hand. Copy these values first. Change one only when you can say why.

Paths start with the museum they are in: `cloth:`, `clay:`, `stone:`. `feel:` means the stone museum's "feel" work, which gave
stone back its free pointer and its floor ring. If a `feel:` file is not on your branch of stone yet, copy the clay file named beside it.

## The five rules

1. **The pointer is always free.** Never call pointer lock. Never put a dot in the middle of the screen.
2. **Drag turns the head.** A click never does.
3. **A click on the floor walks there.** A ring lies under the pointer before the click. A ripple marks the goal after it.
   One sets off within 0.3 s, to the farthest room too: a helper thread looks for the way and tells its beginning as soon as that is certain (`stone:src/stone/engine/router.ts`; `scripts/look/setoff.mjs` measures it).
4. **A click on a work walks up to it, turns to it and opens it.** A second click skips the walk.
5. **Every input gets an answer at once:** a ring, a cursor, a label, a sound or a short tremor. A click that does nothing is a fault.

Stone broke rules 1 to 3 for a while. Both older museums had them. See `lessons.md`, number 1.

## Where the code is

| Part | Copy from | Older version |
|---|---|---|
| Head and hands | `feel:src/stone/engine/visitor.ts` | `clay:src/museum/navigation/VisitorController.tsx` |
| Floor ring | `feel:src/stone/engine/walkto.ts` | `clay:src/museum/architecture/Floor.tsx` |
| Finding a way round things | `feel:src/stone/world/way.ts` | `clay:src/museum/navigation/collision.ts` slides along them |
| Tremor | `feel:src/stone/engine/buzz.ts` | `clay:src/museum/spectacle/overlays/experience.tsx`, stamps only |
| Gamepad | `feel:src/stone/engine/pad.ts` | none outside a headset |
| Thumb stick | `clay:src/museum/ui/TouchJoystick.tsx` | same in cloth |
| All values of the older museums | `clay:src/museum/config/museum.ts`, `MUSEUM.visitor` | `cloth:src/museum/config/museum.ts` |
| Side by side table of every input | `feel:docs/ERGONOMICS.md` | |

## Looking

| What | Value |
|---|---|
| Drag | 0.0032 radians a pixel; 1.5 times that for a finger |
| Smoothing | the view follows at 14 a second: `1 - exp(-dt * 14)` |
| After the hand stops | nothing more. No flick that carries on |
| Arrow keys | 1.6 radians a second |
| Up and down | 55 degrees each way; 83 in stone, where figures tower overhead |
| Width of view | 58 degrees upright (clay), 60 (stone). Never under 62 degrees across, never over 96 upright on a tall phone |
| Click or drag? | 6 pixels for a mouse, 12 for a finger. More than that is a drag |
| Leaning closer | wheel or pinch, up to 2.5 times. A step ends it |

Offer a "look speed" setting that scales the drag. Keep the default at 0.0032.

## Walking

| What | Cloth | Clay | Stone |
|---|---|---|---|
| Walk, metres a second | 1.35 | 1.35 | 3.1 |
| Brisk or run (`Shift`) | 2.3 | 2.6 | 5.9 |
| Long walk by click | walk speed × 1.1 | × 1.1 | rises to 4.6 |
| Eye height, metres | 1.62 | 1.62 | 1.66 |

Choose by size. A pavilion you cross in 30 seconds suits 1.35. Stone is far larger, so it is faster. Measure your longest walk
between two works. If it takes more than about 15 seconds, raise the speed or move the works closer.

- Starting and stopping are eased: 7 a second in cloth and clay.
- A click walk slows over its last 0.7 m and ends within 0.06 m.
- Turning towards a work eases at 4 a second.
- Less than 0.05 m of progress in 0.8 seconds counts as stuck. Search for a way once more, then stop.
- A place no foot can reach shows a red cross for 0.9 seconds. The visitor then walks as near as possible.
- `Esc`, a movement key, the thumb stick or a drag stops a click walk.
- Path search may take at most 4 ms of a frame.

## The floor ring and the ripple

- Ring: inner radius 0.2 m, outer 0.235 m, warm white `#fffaf0`, drawn without tone mapping.
- It fades in and out. It tilts with the floor, and grows a little with distance.
- On a click the ring stays at the goal, and two ripples run out from it for 1.1 seconds.
- Hide it over works, over the page's own panels, and for touch.

## Works

- Within reach (2.6 m in stone) a click opens at once.
- What hangs high or stands elsewhere, such as a relief or a colossus, opens from where the visitor is.
- The label shows as soon as the pointer is on the work, however far off.
- `E` and the prompt mean the work under the pointer, or else the nearest one in front, within 3.4 m.
- Check for near works about 4 times a second, not every frame.
- With reduced motion the visitor is simply there. No walk.

### Cursor

| Over | Cursor |
|---|---|
| A work, a door, a button | pointing hand |
| Floor one can walk on | arrow, with the ring below it |
| Nothing to click | open hand |
| While dragging | closed hand |

### In the hand (inspect view)

Drag turns it: 0.006 radians a pixel sideways, 0.004 upright. The turn eases at 12 a second, the camera at 6. Wheel, pinch, keys and
buttons zoom. Nearest is 0.4 × the height + 0.1 m, furthest 3.2 × the height + 1 m. Cloth and clay turn a work slowly until it is
touched. Stone does not, because its lamp shows the form better.

## Keys

Keep one set across all museums. A key that is held down asks once.

| Key | Does | Where |
|---|---|---|
| `W A S D` | walk | all |
| arrows | up and down walk, left and right turn | all |
| `Shift` | walk faster | all |
| `E` or `Enter` | open what is near | all |
| `M`, `Shift+M` | map; full plan | all; stone |
| `H` | help | all |
| `P` | photo mode | all |
| `Esc` | close, or stop walking | all |
| `Space`, `[`, `]` | pause the tour, stop before, stop after | cloth, clay |
| `T` | time of day in clay; list of things to do in stone. **Choose one meaning** | clay, stone |
| `1 2 3` | hours | stone |
| `L` | mouse look in cloth and clay; list of works in stone. **Use stone's** | |
| `K`, `G`, `F`, `N` | passport, guest book, lamp, next work | stone |
| `Space`, `C` | jump, dive | stone |

Do not act on a key while the visitor types in a field, or holds `Ctrl`, `Alt` or `Cmd`.

## Touch

- One finger drags to look. A tap walks or opens. Two fingers pinch.
- The thumb stick has a rest zone of 0.08. Beyond 0.97 stone runs.
- Keep only a few buttons on a phone and fold the rest away: `stone:src/stone/ui/Hud.tsx`.
- Stop the page itself from zooming over the picture.

## Gamepad

Left stick walks, and its edge runs. Right stick looks at 2.4 radians a second. Dead zone 0.14, curve 1.6. `A` opens, `B` goes back, `X` jumps.

## Tremor (milliseconds)

Seal 28. Floor tap 8. Place one cannot go 14, 50, 14. Work 12. Run 6. Mark found 18, 40, 18. Splash 22. Climb 12. Hard landing 20.

Touch devices only. Never with reduced motion. It has a switch. Safari on iPhone has no vibration for web pages, so never let it
be the only answer.

## Travel

- Going to a room from the map fades: 450 ms in `clay:src/museum/ui/Minimap.tsx`; 240 ms each way in stone.
- Stone flies when the way is over 34 m. The flight lasts at most 3.4 seconds and any key ends it.
- With reduced motion always cut.

## First hint

It appears 1.3 seconds after entry. It names five things: drag, click the floor, `W A S D`, click a work, `H`. It stays 7 seconds in clay
and up to 14 in stone, and can be closed. Show it once. Touch gets its own words.

## Test it by hand

Do this with a mouse, then a phone, then keys alone.

1. Look at the floor. Is there a ring? Click. Does it ripple, and do you walk?
2. Click behind a plinth. Do you go round it?
3. Click a work across the room. Do you walk up, turn and open it? Press `Esc`. Are you where you should be?
4. Drag from one side to the other. Does the view stop when your hand stops?
5. Drag, and let go over a work. It must not open.
6. Never lose the pointer. If it vanishes at any time, stop and fix it.
