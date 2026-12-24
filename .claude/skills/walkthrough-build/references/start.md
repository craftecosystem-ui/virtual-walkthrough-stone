# From a copy of stone to a new museum

Do these in order. Lines marked **DANGER** can break the live museums or publish something that must stay private.
Paths are those of `stone:`. Examples use the id `metal`.

## A. Before copying

1. Look at whether unfinished work on stone has been merged. The three signs:
   - `src/stone/engine/walkto.ts` exists: the free pointer and click to walk are in. If not, merge that work first, or port the behaviour from
     `clay:src/museum/navigation/VisitorController.tsx`. Stone's `visitor.ts` **without** `walkto.ts` is the bad version.
   - The skill **walkthrough-architecture** lies beside this one. If not, ask the owner for it before step 3.
   - `scripts/pieces/fetch/download.mjs` takes the `gltf` archive. If not, see C below.
2. Compare the local `main` with the server's. Copy the newer one.

## B. Copy and rename

1. Copy tracked files only, with `git archive main`. Start a fresh history.
2. **DANGER: rights.** The copy holds about 1.5 GB of stone's works in `public/pieces`. Three are shown by permission only (`BY_PERMISSION` in
   `src/stone/world/collection.ts`), and others belong to the workshop. Take those out **before the first commit**. Keep the repository private and local until all of stone's works are replaced.
   A file in the history of a public repository stays public.
3. **DANGER: settings.** `scripts/deploy/settings.mjs` has stone's store path (`PATH`), repository (`REPO`) and project name written into it. It
   overwrites. Run from a copy, it replaces the settings of the **live stone museum**. Change all three before anybody runs it. Do not link the folder to stone's hosting project.
4. **DANGER: migrations.** Never rename or edit a file in `supabase/migrations`, even where it says stone. The shared database remembers each file's
   name and fingerprint. An edited file stops every release. A renamed one runs a second time.
5. Change the names:

| What | Where |
|---|---|
| id, exhibition, live room, prefix, names, file stem | `src/site.ts`, with the new id added to `SiteId` |
| the guard: the id, both `STONE_REMOTE_…` names, the prefix `stone/` | `src/server/isolation.ts`, `.env.example`, `scripts/deploy/settings.mjs`, `scripts/deploy/pieces.mjs`, `.github/workflows` |
| tests of the guard | `tests/unit/stone-studio.test.ts`, `tests/unit/stone-market.test.ts`, `tests/unit/stone-payments.test.ts`, and the job `test-postgres` in `.github/workflows/deploy.yml` |
| code that asks `siteId() === 'stone'` | `src/server/artisanSeed.ts`, `src/server/contentStore.ts` |
| sign-in cookie | `stone_session` in `src/server/auth.ts` |
| keys kept in the browser: `stone.prefs`, `stone.passport.v1` and so on | search `stone.` in `src`, `app`, `scripts`, `public/sw.js` |
| the live address | all workflows, `scripts/look/engines.mjs`, `scripts/look/trace.mjs`, `docs/PAYMENTS.md` |
| name, title, sharing pictures | `package.json`, `public/manifest.webmanifest`, `app/layout.tsx`, `app/opengraph-image.jpg`, `app/twitter-image.jpg`, `README.md` |
| the interface robot | `site === 'stone'` in `scripts/look/ui.mjs`, together with the word its workflow passes. If only one changes, the robot ignores page errors and stays green |

6. **Leave alone:** the database kinds `stone-piece`, `stone-settings`, `stone-releases`, `stone-state`, and the routes under `/api/stone`. They are repeated in raw database queries. The
   museum's id already keeps rows apart. Rename them all in one commit, or not at all.
7. Delete stone's papers that are not true for you: `docs/AUDIT.md`, and the texts of the credits, privacy and guide pages after you have read them.
8. In `.github/workflows/deploy.yml` switch off the jobs `sculptures`, `migrate` and `production` until the first release. **Keep `verify` and `test-postgres`.**
   Workflows that start after it (`play.yml`) stay off too.
9. Run typecheck, lint, tests, build. It is now stone under a new name. Commit.

## C. Adding one work, all steps

The tools need a token for the public scan library, `SKETCHFAB_API_TOKEN`, in the local settings file. Raw downloads stay **outside** the repository.

| Step | Script | Notes |
|---|---|---|
| 1 find | `scripts/pieces/fetch/search.mjs` | gives the `glb` size only |
| 2 check | `scripts/pieces/fetch/detail.mjs` | licence and page text. It may hold a fixed path of one computer: change it |
| 3 download | `scripts/pieces/fetch/download.mjs` | must take `gltf`. The archive is a zip, but the next scripts read `<key>.glb`. Unpack it in a folder of its own, then repack: `npx @gltf-transform/cli copy scene.gltf <key>.glb`. This command has not been tried on these archives: check one result and its picture sizes first. `<key>` is the first six characters of the scan's id |
| 4 list | `src/stone/world/collection.ts`, `scripts/pieces/orient.json`, `scripts/pieces/trim.json` | a stand in `src/stone/world/plan.ts` too |
| 5 source | `scripts/pieces/sources.mjs` | writes author and licence |
| 6 thin | `scripts/pieces/reduce.mjs` | into a cache folder outside the repository |
| 7 near and far | `scripts/pieces/finish.mjs` | the cache folder needs two parts: `world` for downloads, `team` for the workshop's own |
| 8 whole | `scripts/pieces/full.mjs`, then `scripts/pieces/index-full.mjs` | without the index the museum never asks for the whole scan |
| 9 measure | `src/stone/content/measure.mjs` | writes `src/stone/content/dims.json`, from which the studio judges whether a work fits its stand |
| 10 light | `scripts/world/bake.mjs --probes` | for a **new** stand. A stand that was **moved** keeps its old light, so bake fully |
| 11 check | `scripts/pieces/winding.mjs`, `scripts/pieces/views.mjs`, `scripts/look/pieces.mjs` | look at the pictures |

Two limits to know:

- `tests/unit/stone-collection.test.ts` accepts links to that one library only. For scans from a museum's own site, extend the test, `sources.mjs` and the file naming first.
- Small works fail: the same test wants more than 0.2 m, and `RANGE` in `src/stone/content/check.ts` wants 0.1 m. Lower both for coins, jewellery and small bowls. Do not enlarge works in silence; say "shown larger".

## D. A new building

`scripts/world/geometry.mjs` is written by hand for each of stone's rooms. **Editing the plan alone does not give you a new building.**

1. Write the rooms and stands in `src/stone/world/plan.ts`.
2. Write a builder for each room in `scripts/world/geometry.mjs`. Remove the mountain if you have none.
3. Change the list `names` in `scripts/world/bake.mjs`.
4. Room names are also written into these. Type checking finds many of them, not all:
   `src/stone/engine/engine.ts`, `src/stone/engine/visitor.ts`, `src/stone/engine/shaders.ts` (sizes of the court and tower), `src/stone/sound/index.ts`, `src/stone/sound/rooms.ts`,
   `src/stone/ui/plan2d.ts`, `src/stone/ui/session.ts`, `app/page.tsx`.
5. Run in this order: `scripts/world/glance.mjs` (quick look) → `scripts/world/bake.mjs --draft` → `scripts/world/scatter.mjs` → `scripts/world/collide.mjs` →
   `scripts/world/check.mjs` → `scripts/world/sun.mjs` → `scripts/world/roam.mjs`.
   `scatter.mjs` places boulders and plants and needs a folder of downloaded models. Without a landscape, empty its list instead, or stone's boulders stay in your rooms, solid and visible.
6. The robots and cameras name stone's rooms and works. Change those names in every file of `scripts/look`, in `.github/workflows/pictures.yml` and in `docs/tools/capture-landing.mjs`.

## E. First release

The owner does or approves each line. Nothing here is done from a trial copy.

1. A new code repository, a new hosting project, a new address.
2. A new file prefix, such as `metal/`, and the new id. Both guards name the shared database and bucket on purpose.
3. The new address allowed for sign-in, and in `ALLOWED_ORIGINS`.
4. Values into the local settings file under the names listed in `WHERE` in `scripts/deploy/settings.mjs`. `.env.example` does not list all of them. Then
   `scripts/deploy/hook.mjs` once, `scripts/deploy/settings.mjs`, and again with `--check`.
5. A backup of the shared database, made with the database service's own backup or `pg_dump`. Check that it can be opened.
6. In `deploy.yml` the last check fetches one of stone's models and wants at least one shop listing. Name one of your models. Drop the listing check if you have no shop.
7. The shop's list of materials is stone: `src/stone/market/types.ts`. Change it before opening a shop.
8. Switch the three jobs on. Merge. Watch it to the end.
9. Open **all** live museums afterwards, not only yours. They share the database.
