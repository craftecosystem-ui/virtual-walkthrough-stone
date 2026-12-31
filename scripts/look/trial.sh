#!/usr/bin/env bash
# One trial of a branch beside the live museum, as trace.yml starts them, each on a machine of its own:  trial.sh <what>/<line or case>/<here|live>
set -uo pipefail
[ "$RUNNER_OS" = macOS ] && export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
IFS=/ read -r what how of <<< "$1"; HERE=http://localhost:3199 LIVE=https://carved-mountain.vercel.app; at=$HERE; [ "$what" = pictures ] && { export PART=$how; how=0; }; [ "$of" = live ] && { at=$LIVE; export TELL=1 ONLY_TELL=1; }
if [ "$of" != live ] && [ "$of" != shown ]; then # shown: built and served already
  case $what$([ "$RUNNER_OS" = Windows ] && [ "$how" != 0 ] && [[ ! "$what" =~ ^(passes|read|lamps|first|visit|floor)$ ]] && echo -door) in
    cut|quick|thin|mac|one|fly|door|pair|*-door) export REAL=https://d3rtt6mxyznwx8.cloudfront.net/stone/assets/a556a7f1e1e2; node -e "import('./scripts/look/slow.mjs').then((m) => m.play())" ;; # the CDN is played by the door the browser goes through
    *) export S3_PUBLIC_BASE_URL=https://d3rtt6mxyznwx8.cloudfront.net S3_PREFIX=stone/; node scripts/deploy/pieces.mjs build; node scripts/deploy/world.mjs build ;; # as on Vercel, with the files that lie there
  esac
  [ "$what" = studio ] && { node scripts/look/studio.mjs page; [ "$how" = before ] && git fetch -q --depth 1 origin main && git checkout -q FETCH_HEAD -- src/admin/pipeline; }
  if [ "$what" = jumps ] || [ "$what" = jumpsat ] || [ "$what" = door ] || [ "$what" = pair ] || [ "$what" = first ]; then # the other engine beside it, on a port of its own
    git fetch -q --depth 1 origin "${AGAINST:-99812ffa94f04257d1795a72e4fb718d60aae113}" && git worktree add -q ../other FETCH_HEAD && { cp -cR node_modules ../other/node_modules 2>/dev/null || cp -R node_modules ../other/node_modules; }
    (cd ../other && if [ "$what" = door ] || [ "$what" = pair ]; then node -e "import('./scripts/look/slow.mjs').then((m) => m.play())" && sed -i 's/:3998/:3997/g' assets.json; else node scripts/deploy/pieces.mjs build; node scripts/deploy/world.mjs build; fi; npx next build > build.log 2>&1 || { tail -40 build.log; exit 1; }) || exit 1
    (cd ../other && npx next start -p 3198 > start.log 2>&1 &); for i in $(seq 1 60); do curl -sf -o /dev/null http://localhost:3198/ && break; sleep 1; done
  fi
  npx next build > build.log 2>&1 || { tail -40 build.log; exit 1; }
  (npx next start -p 3199 > start.log 2>&1 &); for i in $(seq 1 60); do curl -sf -o /dev/null $HERE/ && break; sleep 1; done
fi
case $what in
  # whoever skips the flight, after so many seconds on the opening page: what the pictures until they walk are made of (passes), or only how long it takes (read)
  passes|read) READ=$how PASSES=$([ "$what" = passes ] && echo 1) node scripts/look/press.mjs $at enter out ;;
  enter|soon|back|keys|pictures) if [ "$how" = 0 ]; then node scripts/look/press.mjs $at "$what" out; elif [ "$RUNNER_OS" = Windows ]; then DOOR=$how node scripts/look/press.mjs $at "$what" out; else bash scripts/look/thinline.sh "$how" scripts/look/press.mjs $at "$what" out; fi ;;
  # on one Mac, whose chip is like a visitor's, the live museum and this one by turns: here seconds count, not only pictures
  chip) for c in enter back; do for a in $LIVE $HERE; do echo "--- $c $a"; TELL=$([ $a = $LIVE ] && echo 1) node scripts/look/press.mjs $a $c out/$c-$([ $a = $LIVE ] && echo live || echo here) || bad=1; done; done; exit ${bad:-0} ;;
  sky) node scripts/look/sky.mjs $at out ;;
  # whether the title of the opening page keeps its size while loading, all languages, two of them on each machine
  # or those named, all on one machine: titles/as+mr/here, and in one window alone: titles/en.1366/here
  titles|held|five|phone) [[ "$how" =~ ^[a-z] ]] && { export ONLY=${how%%.*}; ONLY=${ONLY//+/,}; [[ "$how" == *.* ]] && export WIDE=${how#*.}; how=0 PARTS=1; }; [ "$what" = five ] && export ONLY=ml,ur,ta,sat,hi && PARTS=4; [ "$what" = phone ] && export ONLY=ta,ml,sat WIDE=390 && PARTS=1; HOLD=$([[ "$what" = held* ]] && echo 3000) SAME=$([ "$of" = live ] || echo 1) node scripts/look/titles.mjs $at out $how ${PARTS:-12} ;;
  # whether one can go in although something never answers: a program, the helpers for meshes, for packed pictures, or the museum's own
  vain|late) LATE=$([ "$what" = late ] && echo 1) node scripts/look/vain.mjs $at $how out ;;
  # the museum that has just gone live, on a Mac: in by the link, the first jumps, and a photograph in the Court
  look) SHOTS=1 PHOTO=1 FIRST=1 NET=1 ROOMS=rim,hall,stepwell,court node scripts/look/press.mjs $at back out ;;
  # the museum that has just gone live, visited for the first time
  visit) export NET=1 SHOTS=1; for c in $([ "$how" = all ] && echo enter back home pictures || echo "$how"); do echo "--- $c"; PART= node scripts/look/press.mjs $at $c out/$c || bad=1; done; exit ${bad:-0} ;;
  # the first jumps of both engines (as below), each asked for at the same second after the link; and with this engine as soon as one can, while nothing is fetched for other places
  jumpsat) for k in 1 2; do for a in $([ $k = 2 ] && echo "3199 3198" || echo "3198 3199"); do echo "--- jumps at $k $([ $a = 3199 ] && echo new || echo old)"; AT=30,60,90 FIRST=1 NET=1 TELL=1 node scripts/look/press.mjs http://localhost:$a back out/at-$k-$a || bad=1; done; echo "--- jumps quiet $k new"; QUIET=1 FIRST=1 NET=1 TELL=1 node scripts/look/press.mjs http://localhost:3199 back out/quiet-$k || bad=1; done; exit ${bad:-0} ;;
  # one machine, by turns, three times: the first jumps, with this engine and with that of the commit in AGAINST, both built here
  jumps) for k in 1 2 3; do for a in $([ $k = 2 ] && echo "3199 3198" || echo "3198 3199"); do echo "--- jumps $k $([ $a = 3199 ] && echo new || echo old)"; FIRST=1 NET=1 TELL=1 node scripts/look/press.mjs http://localhost:$a back out/$k-$a || bad=1; done; done; exit ${bad:-0} ;;
  # one room's first jump on a machine without a chip, one pair: with the older engine first (rim-old) or with this one first (rim-new), and what the time went into
  first) for a in $([ "${how#*-}" = old ] && echo "3198 3199" || echo "3199 3198"); do echo "--- ${how%-*} $([ $a = 3199 ] && echo new || echo old)"; ROOMS=${how%-*} PROFILE=1 FIRST=1 TELL=1 node scripts/look/press.mjs http://localhost:$a back out/$a || bad=1; done; exit ${bad:-0} ;;
  # from the link until one stands in a whole room, by turns on one machine behind one line each: 6-old begins with the older engine, 6-new with this one
  pair) for a in $([[ "$how" = *old* ]] && echo "old new" || echo "new old"); do echo "--- $a"; STAND=1 DOOR=${how%%-*} GATE=$([ $a = old ] && echo 3997 || echo 3998) TELL=1 node scripts/look/press.mjs $([ $a = old ] && echo http://localhost:3198 || echo $HERE) enter out/$a || bad=1; done; exit ${bad:-0} ;;
  # what one sees in the moment of arriving, by a link and by a jump, by day or by night: no floor or water without what it mirrors, and nothing of the room that comes in later
  floor) export HOUR=$how; [ "$RUNNER_OS" = macOS ] && export ROOMS=workshop,sanctum,stepwell,nave,marble,hall,court,star,frieze,bazaar,ring,upper,colossus,dawn,moon,lotus,cells,ante,quarry,rim,cleft; [ "$RUNNER_OS" = Windows ] && export LINKS=workshop; ROOMS=${ROOMS:-sanctum,stepwell} node scripts/look/press.mjs $at floors out ;;
  studio) node scripts/look/studio.mjs $at ;; # before: with the helpers of the version that is live, which is to be red
  # the same Mac: the same places in the live museum and in this one, on one sheet
  look) for a in $LIVE $HERE; do node scripts/look/press.mjs $a pictures out/pictures-0-$([ $a = $LIVE ] && echo live || echo here) || bad=1; done; pip3 install --quiet --break-system-packages pillow; python3 scripts/look/sheet.py out out/sheet.jpg || bad=1; exit ${bad:-0} ;;
  # all that needs a Mac's chip and no older engine, one after another on one machine: the longest piece of a traced photograph, and the flight behind a thin line
  one) echo "--- photograph"; MOST=150 npx tsx scripts/look/cut.mjs out/photograph high floor 6 || bad=1; echo "--- fly here"; FLY=1 DOOR=$how node scripts/look/press.mjs $HERE enter out/here || bad=1; exit ${bad:-0} ;;
  # the whole flight behind a line of so many Mbit/s, live and here: whether it is ever dark on the way
  fly) for a in $LIVE $HERE; do echo "--- fly $a"; FLY=1 DOOR=$how TELL=$([ $a = $LIVE ] && echo 1) node scripts/look/press.mjs $a enter out/$([ $a = $LIVE ] && echo live || echo here) || bad=1; done; exit ${bad:-0} ;;
  # seconds until "Enter" with this engine and with that of AGAINST, on one machine in the same minutes, each behind a line of its own
  door) (GATE=3997 SHUT=1 DOOR=$how node scripts/look/press.mjs http://localhost:3198 enter out/old > old.log 2>&1) & GATE=3998 SHUT=1 DOOR=$how node scripts/look/press.mjs $HERE enter out/new; bad=$?; wait; echo "--- the older engine"; cat old.log; exit $bad ;;
  # the Sanctum's two lamps from near by, by day and by night, live and here
  lamps) for a in $([ -n "${BESIDE:-}" ] && echo $LIVE) $HERE; do HOUR=$how PART=1 TELL=1 node scripts/look/press.mjs $a pictures out/pictures-0-$([ $a = $LIVE ] && echo live || echo here) || bad=1; done; pip3 install --quiet --break-system-packages pillow || pip install --quiet pillow; { python3 scripts/look/sheet.py out out/sheet.jpg || python scripts/look/sheet.py out out/sheet.jpg; } || bad=1; exit ${bad:-0} ;;
  # one machine, by turns, three times: the first jump into the farthest room, at once after the door
  far) for k in 1 2 3; do for a in $LIVE $HERE; do echo "--- far $k $a"; ONLY_TELL=$([ $a = $LIVE ] && echo 1) WATCH=20 CASES=jump node scripts/look/coming.mjs $a high 0 out/$k-$([ $a = $LIVE ] && echo live || echo here) || bad=1; done; done; exit ${bad:-0} ;;
  line) MOST=900 bash scripts/look/thinline.sh "$how" scripts/look/thinline.mjs $at out ;;
  # a slow machine is still in the Cleft after 45 s, where hardly a stand is to be seen
  cut) CDN=$how WATCH=$([ "$how" = bare ] && echo 240 || echo 45) CASES=walk node scripts/look/coming.mjs $at high 70/16 out ;;
  quick) WATCH=60 CASES=$how node scripts/look/coming.mjs $at high 0 out ;;
  mac) HALT=5000 WATCH=90 CASES=$how node scripts/look/coming.mjs $at high 0 out ;; # a chip as visitors have it: graphics lost, and halts that lead to it
  thin) WATCH=90 CASES=$how node scripts/look/coming.mjs $at high 16 out ;;
esac
