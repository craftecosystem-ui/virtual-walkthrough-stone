# Pictures and frame times on a computer with a graphics chip

Windows, Node 24, Git, Chrome and the GitHub command line (`gh`). In Git Bash or PowerShell; every line from the folder of the repository.

1. `gh auth login` once: runs keep their files only for somebody who is signed in. Any account will do.
2. `git clone https://github.com/craftecosystem-ui/virtual-walkthrough-stone.git stone`, `cd stone`, `git fetch origin <commit>`, `git checkout FETCH_HEAD`, `npm ci`.
3. `npx tsx scripts/look/here.mjs light <run>` puts the finished stone and light of that run into `public/world`. The files of a run are kept for seven days.
4. Pictures, on the strong chip: `$env:CHIP='RTX'; npx tsx scripts/look/here.mjs pictures high`. Every room by day, gold and night, and the great fall.
5. The table beside the live museum, on the small chip: `$env:CHIP='Radeon'; npx tsx scripts/look/here.mjs table low 3`. The live museum is laid beside the repository, in `../stone-live`. Leave the computer alone meanwhile, and other programs closed.

In Git Bash write `CHIP=RTX npx tsx …` instead of `$env:CHIP='RTX'; npx tsx …`.

Both first say which chip Chrome draws with, and stop when it is the wrong one. Then choose it for Google Chrome in Windows: Settings, System, Display, Graphics. The small chip must be switched on in the BIOS if Windows does not know it.

The results lie in `scripts/out/here`: `pictures/eyes-<room>-<turn>-<hour>.jpg` with `pictures/eyes.json`, and `table/table.txt` with the single turns beside it. `chip.txt` in each folder names the chip.
