---
name: walkthrough-build
description: Build a new 3D virtual walkthrough, museum, gallery or showroom of a craft in the browser, and make it better than the earlier ones (hand block printing, clay, stone). Use it when starting a walkthrough for a new craft such as metalwork, weaving, wood or glass; when adding a room, work, feature, game, tour or shop to one that exists; when judging whether a walkthrough is good enough to release; and when somebody says a museum feels worse, emptier, darker or more cartoonish than the last one. Holds the order of work, the rules, the quality bar, a catalogue of every feature with the file to copy, a scorecard and the mistakes already made.
---

# Build a walkthrough that beats the last one

Three museums exist. Each new one starts from the best of them, loses nothing, and goes further.

| Short name | Repository | Craft | Take from it |
|---|---|---|---|
| `cloth` | `virtual-walkthrough` | hand block printing | print studio, visitors' wall, photographs as works |
| `clay` | `virtual-walkthrough-clay` | clay | guided tour on foot, deep zoom, translated content, staff tools, controls |
| `stone` | `virtual-walkthrough-stone` | stone | renderer, whole scans, lamp, games, making stations, bazaar, film, robots, release |

This skill lives in the stone repository. Get read access to all three and put them side by side in one folder.
Paths here begin with the short name: `clay:src/museum/tour/engine.ts` is that file in the clay repository. `feel:` is work on stone's controls that may still
be on its own branch. If the file is missing in stone, use the clay file named with it. Never change an older museum while you build a new one.

## Read this first, by task

| Your task | Read |
|---|---|
| A new museum | this page to the end, then `references/lessons.md`, then each file at its step |
| A new feature | its row in `references/features.md`, then steps 6 and 8 below |
| A new work or scan | `references/content.md` and "Scans" in `references/rendering.md` |
| It feels wrong in the hand | `references/interaction.md` |
| It looks false, blurred or dark | `references/rendering.md` |
| It is slow, or stuck on loading | the skill **walkthrough-performance** |
| Rooms, routes, plan, map | the skill **walkthrough-architecture** |
| Is it good enough? | `references/checklist.md` |
| Going live | `references/release.md` |

## Rules that must not be broken

**In the hand**
1. The pointer is always free. No pointer lock, no dot in the middle.
2. Drag looks. A click on the floor walks there, with a ring and a ripple. A click on a work walks up and opens it.
3. Whatever the older museums could do, the new one can do. Prove it by using both.

**Picture**

4. Never blend old frames. Never draw below one canvas pixel for each page point. Never lower a quality the visitor chose.
5. Edges are smoothed 4 times from Medium up. Shadows have no noise.
6. The whole scan stands near the visitor, with the largest pictures its source offers.
7. Everything needed is downloaded on the loading screen.
8. Never trade quality for speed without asking the owner.

**Truth**

9. Only CC0, CC BY 4.0, or the owner's own works. Every one is credited.
10. No invented makers, dates, reviews or prices. Estimates say that they are estimates.
11. India only in the official depiction.

**Safety**

12. Secrets: names only, never values. The repository is public.
13. The database and file store are shared by live museums. Every row carries the museum's id, every file its prefix. Migrations only add.

**Work**

14. A feature is finished when it has a home page card with a real picture, words in three languages, help, a test, and a person has looked at it.
15. Say what you did not check. After a release only `main` remains.

## Questions for the owner

Ask these on the first day, all at once. Go on with the answer in brackets if none comes.

1. Name of the museum, short id and web address? (id = the craft in one word, such as `metal`)
2. Which works does the workshop own, and may we scan and sell them? (none until confirmed)
3. Which regions, techniques and makers must be there? (India first, then the world)
4. What must a visitor remember? (one great place and one thing they did with their hands)
5. Shared database and file store, as before? (yes, with its own id and prefix)
6. Languages? (English, Hindi, Bengali)
7. Is there a shop, with prices? (rooms and listings ready, payment off)

Only the owner can give: accounts and keys, consent of makers, prices, permission for a restricted scan, and the final yes to go live.

## The order of work

Do not build rooms before step 3 is agreed. Do not polish before step 5 walks well.

### Step 1. Play the older museums

Run each one and walk for ten minutes. `npm ci`, then `npm run dev`. No settings are needed.
Go through the hand test at the end of `references/interaction.md`. Copy `references/checklist.md` into the new project's notes. Check its numbers and
write down what you will beat. Choose **at least five areas** to be clearly ahead in. Two of them must be from Picture, Works or Feel.

### Step 2. Make the new repository

Start from a copy of **stone's `main`**, with a fresh history. Copy tracked files only (`git archive main`), so that no local settings, data or keys come along. Node 24.

**Rename at once, before the first run:**

| What | Where in `stone:` |
|---|---|
| id, exhibition, live room, prefix, names, file stem | `src/site.ts`. Add the new id to `SiteId`, and later in the other museums too |
| the id written into the guard, and the names `STONE_REMOTE_DB`, `STONE_REMOTE_MEDIA`, prefix `stone/` | `src/server/isolation.ts`, `.env.example`, `scripts/deploy`, `.github/workflows` |
| places that ask `siteId() === 'stone'` | `src/server/artisanSeed.ts`, `src/server/contentStore.ts` |
| keys kept in the browser and other names that begin `stone.`, `stone-` or `stone:` | search `src`, `app` and `public/sw.js` |
| **the live address** | every workflow, and `scripts/look/engines.mjs`, `scripts/look/trace.mjs`. If you forget this, your checks test the stone museum and stay green |
| name, title, icon, sharing pictures | `package.json`, `public/manifest.webmanifest`, `app/layout.tsx`, `app/opengraph-image.jpg`, `README.md` |

Then search the whole project for `stone`, `carved` and `mountain`, and judge each hit. Folder `src/stone` may be renamed in one commit of its own.
Update `tests/unit/sites.test.ts`. Run typecheck, lint, tests and build. It should still be the old museum under a new name. Commit.

**Do not deploy yet.** Switch off the release workflow until step 9. Never run a migration on the shared database from a copy.

What belongs to stone and will be replaced:

| Content | File in `stone:` |
|---|---|
| Plan: rooms, stands, routes | `src/stone/world/plan.ts` |
| Building carved from the plan | `scripts/world/geometry.mjs` |
| Works and sources | `src/stone/world/collection.ts` and its two further parts, `src/stone/world/sources.json`, `public/pieces` |
| Turns, cuts and names of scans | `scripts/pieces/orient.json`, `scripts/pieces/trim.json`, `scripts/pieces/team.json` |
| Light and exposure for each room | tables `EXPO`, `WHITE` and `CUBES` in `src/stone/engine/engine.ts`, `src/stone/world/lights.ts` |
| Surfaces | `scripts/world/textures.mjs`, `src/stone/world/layers.json`, `src/stone/engine/shaders.ts` |
| Demonstrations and games | `src/stone/making`, `src/stone/games` |
| Film, moments, seals, marks | `src/stone/content/film.ts`, `src/stone/world/moments.ts`, `src/stone/ui/seals.ts`, `src/stone/world/marks.ts` |
| Words | `src/stone/i18n` |

The engine names stone's rooms in many places. Move those into the plan or one settings file as you go. It makes the next museum easier.

### Step 3. The idea, the plan and the list of works

1. Write one sentence that no other museum could use. Stone: "a palace cut out of one mountain". The building itself should show the craft.
2. List the stages of the craft from raw material to finished work. Each stage becomes a room, a demonstration or a game.
3. Draw the plan with the skill **walkthrough-architecture**.
4. Make the list of works with `references/content.md`: find, check the licence, note the picture size. **Do this before you fix the rooms.** The works you can
   really get decide the rooms.
5. For each room write: its star work, one thing to do, its sound, its light, and what the visitor sees through the door.
6. Show the owner the sentence, the plan and ten best works. Wait for a yes.

### Step 4. One perfect corner

Build one stand with one work, in final quality: scan, material, light, label, lamp, turning. Put a picture of it beside stone's best.
If it is not better, find out why now. Everything later repeats this corner.
**If the craft is not stone, change the scan pipeline first.** It removes metal, gloss and roughness. See "Metal, glass, glaze and cloth" in `references/rendering.md`.

### Step 5. The whole building in grey, walked

Rough rooms, true sizes, stands as boxes. Walk it with mouse, phone and keys. Run the walking robot. Time the way between works.
Change the plan now, while it is cheap. The hand test must pass here.

In stone's pipeline: edit the plan → `scripts/world/glance.mjs` for a quick look → `scripts/world/bake.mjs --draft` → `scripts/world/collide.mjs` → `npm run dev`. The bake needs
plenty of memory; the command is in `stone:docs/DESIGN.md`. Then `scripts/world/check.mjs` and `scripts/world/roam.mjs`.

### Step 6. Rooms and features

Room by room, not layer by layer. Finish each room: works, light at every hour, sound, thing to do, labels, map, tour, translation, card.
For each feature:

1. Read its row in `references/features.md`. Open the file to copy. Use it in the old museum once.
2. Copy its behaviour first. Then improve it.
3. Add it to the side panel, help, guide, home page, credits if needed, and the scorecard.
4. Write a test that fails without it.

Must be there on opening day: controls, loading, entry, map, languages, quality, help, guided tour **and** film, inspect with lamp, deep zoom, sound, hours, passport,
photo, guide, credits, QR labels, deep links, access settings, studio. The rest may follow, if the owner agrees.

### Step 7. Speed

Use the skill **walkthrough-performance**. Measure on a laptop with weak built-in graphics.
Bar: under 20 seconds to the door on that laptop, 60 frames a second on Medium in every room, no freeze after Enter. Reach it by cheaper work, not by a worse picture.

### Step 8. Look, then judge

Take pictures of every room in every hour and of every work. **Open them and look.** Fill in `references/checklist.md` with facts.
Let somebody who has never seen it walk for ten minutes. Say nothing. Write down where they stop.

### Step 9. Release

Follow `references/release.md`. Settings first, then a backup, then the additive migration, then the site. Watch the robots on the live address. Open it on a phone.

### Step 10. Leave it better

- Add your mistakes to `references/lessons.md`.
- Add your new features to `references/features.md`, and a column to `references/checklist.md`.
- Copy the skill folder into the new repository, so the next museum starts from here.
- Delete trial branches and worktrees.

## The quality bar in one paragraph

A visitor opens the page on an ordinary laptop. In under 20 seconds they stand in a place they have never seen. They click the floor and walk. Nothing blinks, crawls or pops.
They walk up to a work and see the tool marks. They turn it, light it from the side, and read a true label in their own language. In every room there is something to do.
Before they leave they have made something. The credits tell the truth. And a person who knew the last museum says this one is better.

## When the craft changes: what to think of

| Craft | Hardest thing | Think of |
|---|---|---|
| Metal | shine: hard to scan, needs something to reflect | patina and wear by hand, a probe at each stand, polarised photographs, soft bar lamp, fire and hammer sound |
| Weaving | thin, soft, seen from both sides | deep zoom, light through the cloth, slow sway, a loom to work |
| Wood | grain, dark hollows | true-size grain, side light, the smell told by sound and words |
| Glass | see-through, cannot be scanned well | modelled forms named as models, real refraction for a few works |

### Example: metalwork

- **Idea:** a foundry inside a bell, or a house poured in one casting. The visitor follows the metal from ore to polish.
- **Stages:** ore, furnace, wax and mould (lost-wax casting), pouring, forging, sheet and repoussé, inlay and wire, engraving, patina and polish.
- **To do:** pour a mould, raise a bowl with a hammer, lay silver wire, find makers' punches with the lamp (stone's masons' marks), strike bells and hear them ring.
- **Stone's parts to reuse:** gold and inlay demonstrations, carve game as engraving, mend game, lamp, seals.
- **First corner (step 4):** one bronze with patina and one polished bowl. If the bowl looks like plastic or grey plaster, stop and fix metal and reflections.
- **Beware:** weapons, sacred bronzes and looted works need the owner's view. Do not name an alloy the source does not state.
- **Clearly ahead in five:** true metal; 4096 pixel pictures; deep zoom joined to scans; tour on foot and film; labels in three languages.
