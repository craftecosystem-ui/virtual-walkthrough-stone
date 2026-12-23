# Mistakes we made, and how not to repeat them

Each one happened in one of the three museums. Read this before you start and again before you release.

## The big four

### 1. What felt good was silently lost
Cloth and clay had a free pointer, a floor ring and click to walk. Stone was written anew with its own engine. The first click took the pointer, a dot
stood in the middle, a click on the floor did nothing. The feature list still said "Yes" for clay's controls. The owner had to find it.
**Do:** before writing any new engine, play the old museum for ten minutes and write down every answer it gives. Use `interaction.md` as the test. A feature counts as kept only when
somebody has *used* both, side by side.

### 2. Quality was traded for speed without asking
To save time, stone blended old frames into new ones and drew fewer pixels while moving. Turning works left trails, and the picture went soft. First the trails were patched. In the end it was all removed.
**Do:** make the work cheaper, not the picture worse. Draw only the rooms in view, build shaders once, bake light. If quality must give, show the owner both pictures and ask.

### 3. Checks that could not fail
- A broken shader gave a dark picture, and the picture run stayed green.
- The picture comparison has no baselines, so it skips and stays green.
- Nearly silent sounds passed, because only the file's existence was checked.
- The walking robot judged a room before it had loaded.
**Do:** break the thing on purpose and see the check go red. Fail on *any* error in the page. A skipped check is not a passed check: say "skipped".

### 4. Home page cards came late, without pictures
New rooms and features went live while the home page did not know them.
**Do:** the card and its real picture are part of the feature. See `content.md`.

## Picture

- **Noise in shadows crawls.** A pattern that turns every frame looks fine in a still picture and alive in motion. Use fixed filters.
- **Judging from still pictures only.** Trails, shimmer and blinks show only in motion. Use `hand.mjs` and `trace.mjs`.
- **Half a pixel.** Depth read off centre made stripes on slanted walls.
- **A comment swallowed the lamp.** A `//` in the middle of a long line switched off the code after it. Keep shader lines short, one idea each.
- **Small pictures on fine scans.** The easy download had 1024 pixel pictures. Nobody looked until works were seen close up. Print sizes on the first day.
- **Works facing the wall or inside out.** One statue faced away, one relief was wound backwards. Look at every model from the front, and run the winding check.
- **Too dark.** Works under arches were never looked at in every hour.
- **Changing quality in mid-visit froze the page.** Build the new setting first, or save it for the next visit.

## Speed and loading

- Clay once took 220 to 300 seconds to start on Windows, because of too many different shaders. It now takes about 43. Count shader programs from the first week.
- Texture look-ups inside branches are compiled again and again.
- Firefox stopped at 94 % because of the service worker. Test each engine with an *old* copy of the site stored, not only a clean one.
- Everything drawn at once: stone's court took 41 ms until hidden rooms were left out.

## Server and data

- **The Bazaar worked in tests and failed live.** Tests ran on SQLite, the live museum on Postgres. Test on both.
- Visitors' prints were open to anyone before approval. Private until approved, with names nobody can guess.
- Request bodies had no limit while being read. Cap them.
- Two curators could overwrite each other. Send the version with every change and refuse an old one.
- The touch model was built with another loader than the one the browser uses, and did not fit. One loader for both.

## Content

- The credits said that no sound was generated. Some were. Check every sentence on the credits page against the files.
- A relief that was probably a cast was shown as an original. It was removed.
- Labels stayed in English when the interface became Hindi and Bengali. Plan for translated content on the first day.
- New works were missing from the games, the guide and the map. Keep one list and let everything read it.

## Design

- Rooms were quiet and empty: large, handsome, nothing to do. Give each room a star, a thing to do and a sound.
- Room names lay over each other on the map, and notes over each other on phones. Look at every state on a small screen: `stone:scripts/look/ui.mjs`.
- One key had different meanings in different museums. Keep the table in `interaction.md`.
- Rain wet the floors but not the light on the reliefs. When you add an hour or weather, list everything it should touch.

## Working together

- Several people changed the renderer at once. Give each file one owner at a time, and each person a branch and a worktree.
- Trial branches stayed on the server for days. Delete them the same day.
- "Done" was said for things nobody had tried: a real phone, a worn headset, a real payment. **Say what was not checked.**
- Scripts held paths of one person's computer. Pass paths as arguments. Search for them before each push.

## Still open in stone

Close these in the next museum: small pictures on scans; no real phone tried; no headset worn; AR not tried by hand; no real payment made; sound not judged by a person; no
guided tour on foot; no deep zoom; labels in English only. See also `stone:docs/AUDIT.md`.

## Add yours

End each project by adding its mistakes here, three lines each: what happened, how it was found, what to do. That is how each museum gets better than the one before.
