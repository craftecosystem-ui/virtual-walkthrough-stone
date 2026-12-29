# Tests, robots, release

Commands are run from the new museum's folder. Paths are those of `stone:`.

## On your own machine

```bash
npm ci
npm run typecheck && npm run lint && npm test
npm run build && npm start -- -p 3210
```

Local runs use SQLite and a folder, both in `.data/`. No settings are needed. Never point a local run at the live database.

## The checks

| Check | Asks | File |
|---|---|---|
| Unit tests | rules, sums, plan, words, credits | `stone:tests/unit` |
| `scripts/look/opens.mjs` in Chrome, each quality | does every shader compile, is the console clean, is no room black? Tests, types and lint see none of this | `stone:.github/workflows/deploy.yml` |
| Same tests on Postgres | does it work on the database that is live? | `stone:.github/workflows/deploy.yml` |
| Holes | can one see through the building? | `stone:scripts/world/check.mjs` |
| Sun leaks | does sun come through solid wall? | `stone:scripts/world/sun.mjs` |
| **Robot that walks** | can a visitor get stuck or fall out? | `stone:scripts/world/roam.mjs` |
| **Robot that plays** | do mouse and keys do what they should in a real browser? | `stone:scripts/look/play.mjs` |
| Hours and collections | dial, plan, travel | `stone:scripts/look/sky.mjs` |
| Three browser engines | Chrome, Safari and Firefox, desk and phone | `stone:scripts/look/engines.mjs` |
| Works in motion | is a turning work as sharp as a still one? | `stone:scripts/look/hand.mjs` |
| Blinks | does the brightness jump? | `stone:scripts/look/trace.mjs` |
| Every state of the interface | does anything overlap, on desk and phone? | `stone:scripts/look/ui.mjs` |
| Sounds | is each one there, and not almost silent? | `stone:tests/sound/render.mjs` |
| Presence | do two visitors see each other? | `clay:scripts/live-presence-test.mjs` |
| Headset | does the session work in an emulator? | `clay:scripts/xr-emulator-test.mjs` |
| Pictures against a baseline | did a view change? | `clay:scripts/visual-regression.mjs` |

**Make each check fail once on purpose** before you trust it. See `lessons.md`, number 3. The picture baseline is the warning example: cloth and clay have the
script, but their baseline folders are empty, so the job skips with a note and stays green.

## Pictures are looked at by a person

A script can say that a picture exists. It cannot say that it is good.

1. Take pictures of every room in every hour, and of every work: `stone:scripts/look/shoot.mjs`, `stone:scripts/look/pieces.mjs`.
2. Open them. Look for darkness, blur, floating, cut heads, wrong colours, text over text.
3. Put them beside the last release and beside the older museums.
4. Write down what you saw. "All checks passed" does not replace this.

## Runs on GitHub's machines

A laptop with weak graphics cannot take the high pictures. GitHub's `macos-15` runners have a graphics chip.

| Workflow in `stone:.github/workflows` | Starts | Does |
|---|---|---|
| `deploy.yml` | pull request, `main` | checks; on `main` also the release |
| `play.yml` | after a release | walks, plays, three engines, robot with three seeds |
| `pictures.yml` | by hand | pictures of the live museum |
| `trace.yml` | branches `check/**` | brightness, works in motion, cost of each part |
| `preview.yml` | branches `look/**` | bakes and photographs a trial version |
| `ui-preview.yml` | branches `ui/**` | the interface in every state |
| `start.yml` | branches `start/**` | start-up time on Windows |
| `ci.yml` | pull request | query counts, picture comparison |

Ubuntu runners have no graphics chip. Their pictures are drawn by the processor: fine for comparing, wrong for judging speed.

## From the last bake to the release

1. Write the number of the finished `light` run into `.github/light-run` and push the tree as a branch `after/<name>`. `stone:.github/workflows/after.yml` puts the bake
   in place and does everything that follows from it at once: tests as for `main`, robots, what a visit fetches, the opening on low, medium and high, triangles from
   every room, the first step, every page, the landing page's pictures, and a rehearsal of the sculptures' way to the file store. It publishes nothing.
   New stone needs new tables first: `tables/<name>` runs `stone:.github/workflows/tables.yml`, and its number goes into `.github/tables-run`. Meanwhile `after/early-<name>`
   already sends the robots and takes the home page's pictures that need no tables; `after/rest-<name>` then does what is left.
2. Look at the sheet in the artifact `landing`. Then put its `public/brand/landing`, its `app` pictures and `captured.json` in place of the old ones; `gather` has failed if one is missing.
3. `gh run download <light run> -n world-7 -D ../baked`, then `npx tsx scripts/world/land.mjs ../baked`: the same bake in the repository, and from then on the tests walk on
   the carved stone. It stops if the bake is of another stone than the tree lays. Commit both, delete the branch.
4. `npx tsx scripts/world/budget.mjs --says` prints the figures that `README.md`, `docs/MUSEUM.md` and `docs/ARCHITECTURE.md` name. Then the release, below.

## The release, step by step

The first release of a new museum needs more: part E of `start.md`.

1. Work on a branch. Open a pull request. All checks green.
2. Look at the pictures. Fill in `checklist.md`.
3. Get the owner's yes. Merge to `main`.
4. The workflow then does the rest, in this order:
   checks → models to the file store under a name made from their contents → database migrations → build → wait until the health page reports this very commit on the shared database →
   open the pages and fetch one model.
5. The play robot runs on the live site. Wait for it.
6. Open the live museum yourself, on a laptop and on a phone. Clear the site's stored data first, then try once more with it.
7. Tell the owner what changed, what was not checked, and what looks worse, if anything.

If the live site is wrong, put the last good release back first. Look for the cause after that.

## Secrets

- **Names only, never values.** Not in code, logs, pictures, commit messages, issues or chat.
- Values live in the local settings file, which git ignores, and in the stores of the build services.
- `stone:.env.example` lists names with empty values. It misses some used by scripts, such as `SKETCHFAB_API_TOKEN` and `VERCEL_DEPLOY_HOOK_URL`. Add every name you meet.
- `stone:scripts/deploy/settings.mjs` copies values to the stores and prints names only. **It overwrites, in the museum named inside it. Check that name first.** `--check` tells what is missing.
- Never open or print a client secret file. Never give a script a value on the command line, where it lands in the history.
- If a value was shown anywhere, treat it as lost. Change it, then clean up.
- The repository is public. No private addresses, account names, bucket names or paths of somebody's own computer.

## The shared database and file store

The live museums share one Postgres database and one file bucket. A mistake in one museum can break the others.

- Every row carries the museum's id: `site`, from `stone:src/site.ts`. **Every query for a museum's own rows filters on it.**
- Every file lies under the museum's own prefix.
- People, sessions and roles are shared.
- `stone:src/server/isolation.ts` refuses a remote database or bucket that is not named on purpose. Keep it, and change its names for the new museum.
- Migrations only add. Never rename or drop. Never edit or rename a file that was applied: the runner compares fingerprints. All museums must keep working with the new shape: `stone:supabase/migrations`.
- Test on Postgres, not only on SQLite. Stone's Bazaar failed live because of that difference.
- Take a backup before the first migration of a new museum. Never run a delete by hand on the live database.

## Only `main` remains

- Trial branches are for a day. When the result is in `main` or thrown away, delete the branch **here and on the server**, and remove its worktree.
- Look first: `git log main..branch` must show nothing you want to keep. Never delete somebody else's work in progress.
- After a release `git branch -a` shows `main` and nothing else, unless someone is still working.

## Commits

One change, one commit. Say in plain words what a visitor gets from it. Commit under the name the owner has set for the repository, and add no other credits.
