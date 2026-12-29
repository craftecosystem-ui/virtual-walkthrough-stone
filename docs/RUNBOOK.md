# Pictures and frame times on a computer with a graphics chip

Windows, Node 26, Git, Chrome and the GitHub command line (`gh`). In Git Bash or PowerShell; every line from the folder of the repository.

1. `gh auth login` once: runs keep their files only for somebody who is signed in. Any account will do.
2. `git clone https://github.com/craftecosystem-ui/virtual-walkthrough-stone.git stone`, `cd stone`, `git fetch origin <commit>`, `git checkout FETCH_HEAD`, `npm ci`.
3. `npx tsx scripts/look/here.mjs light <run>` puts the finished stone and light of that run into `public/world`. The files of a run are kept for seven days.
4. `$env:CHIP='RTX'; npx tsx scripts/look/here.mjs dark` looks for faces the light forgot, in three parts, and says of each whether it came to its end. Black patches make it end with an error: that is its answer, not a fault.
5. `$env:CHIP='Radeon'; npx tsx scripts/look/here.mjs table low 3` sets this museum beside the live one, on the small chip. The live museum is laid beside the repository, in `../stone-live`. Leave the computer alone meanwhile, and other programs closed.
6. `$env:CHIP='RTX'; npx tsx scripts/look/here.mjs pictures high`: every room by day, gold and night, and the great fall.
7. `$env:CHIP='RTX'; npx tsx scripts/look/here.mjs opens` builds the site and goes through every room on low, medium and high. Only for a commit that has `scripts/look/opens.mjs`, which came with the joined work.

In Git Bash write `CHIP=RTX npx tsx …` instead of `$env:CHIP='RTX'; npx tsx …`.

Each first says which chip Chrome draws with, and stops when it is not the one named. They change no setting of the computer: let Chrome have the right chip in the way already used there for other measurements.

The results lie in `scripts/out/here`: `dark/dark-<part>.json` with pictures of the largest patches, `table/table.txt` with the single turns beside it, `pictures/eyes-<room>-<turn>-<hour>.jpg` with `eyes.json`, `opens/opens-<tier>-<room>-<side>.jpg`. `chip.txt` in each folder names the chip.

## Packages held back

Looked up and tried on 29 December 2026. All other packages the museum names itself and that were raised that day are at their newest stable release.

| Package | Stays at | Newest | Why | Can move when |
|---|---|---|---|---|
| `typescript` (TypeScript 6, for ESLint, `next build` and one test) | 6.0 | 7.1.2 | typescript-eslint 8.79.0 asks for `>=4.8.4 <6.1.0`. With 7.1.2 ESLint stops with "Error: typescript-eslint does not support TS 7.0." `next build` itself compiles and starts its check with 7.1.2, and then stops at `tests/unit/stone-own-keys.test.ts`: "TS2339: Property 'createSourceFile' does not exist", since 7 no longer has that part of TypeScript 6 | typescript-eslint works with TypeScript 7, and that test reads the code another way |

`npm run typecheck` uses TypeScript 7.1.2 already (`@typescript/native`).
