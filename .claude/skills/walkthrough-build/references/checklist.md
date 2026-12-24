# Scorecard: better than the last one

Fill the last column with facts. "Looks good" is not a fact.

**Pass:** at least equal to the best of the three in every row, and clearly ahead in at least five. Two of those five must be from *Picture*,
*Works* or *Feel*. A row may be left out only if the craft has no use for it, and the owner agrees in writing.

Numbers were counted in the code in December 2026. Count again when you start: the museums keep changing.

## Feel

| Area | Cloth | Clay | Stone | Bar for the next one | Yours |
|---|---|---|---|---|---|
| Free pointer, no dot | yes; mouse look on `L` | same | lost, then restored by the feel work | always free | |
| Click the floor to walk, with ring | yes | yes | lost, then restored, with ripple | ring, ripple, way round things | |
| Click a work: walk, turn, open | yes | yes | lost, then restored | yes, second click skips | |
| Inputs | mouse, keys, touch, VR | same | adds gamepad, tremor, wheel to lean in | all of stone's | |
| Walk and brisk, m/s | 1.35 / 2.3 | 1.35 / 2.6 | 3.1 / 5.9 | fits the size; under 15 s between works | |
| Never stuck | slides along walls | same | robot tests every release | robot, 3 seeds, no trap | |

## Picture

| Area | Cloth | Clay | Stone | Bar | Yours |
|---|---|---|---|---|---|
| Quality settings | 4 | 4 | 3, plus Auto and Ultra | 4 real ones, plus Auto | |
| Least canvas pixels a page point | 0.75 | 0.75 | 1 | 1 | |
| Most | 2 | 2 | 2 | 2 | |
| Metal, gloss, glaze shown truly | by material settings | by material settings: `clay:src/museum/materials/sourcedFinish.ts` | **no metal in scanned works** | true for the craft at hand | |
| Largest shadow map | 4096 | 4096 | 4096 | 4096, no noise | |
| Edge smoothing | SMAA filter, 0 samples; none on Low: `cloth:src/museum/effects/PostFX.tsx` | same: `clay:src/museum/effects/PostFX.tsx` | 4 samples; 2 on Low | 4 samples | |
| Old frames blended | no | no | tried and removed | never | |
| Work pictures, pixels | photographs with deep zoom | 1024 cap: `clay:scripts/optimize-sourced.mjs` | 4096 in 154 of 186 whole models, 2048 near by, 1024 in the workshop's 15 and one more | **4096 where the source has it** | |
| Triangles near the visitor | simple shapes and photographs | thinned copies | whole scan; middle value 237,000, the largest 3.3 million | whole scan | |
| Light | real-time, probes | real-time, probes | baked bounce, one sun map an hour | baked bounce, and a probe at each shiny work | |
| Frame time on a weak laptop | measure | measure | court 27 ms after its fix | target 17 ms on Medium; never above 27. Not by a worse picture | |
| Start on Windows | measure | 43 s, was 220 to 300 | measure with `start.yml` | under 20 s | |

## Works and content

| Area | Cloth | Clay | Stone | Bar | Yours |
|---|---|---|---|---|---|
| Works on show | 41 textiles | 21 traditions, 16 workshop pieces, 65 scans | 186 | **190 or more, or fewer and far better** | |
| Real scans, not simple shapes | few | about half | all 186 | all | |
| Workshop's own | 20 | 16 | 15 | 20 | |
| Unconfirmed or placeholder | some | the 21 traditions | 12 of the 15 workshop pieces | none on opening day | |
| Credits complete and tested | yes | yes | yes, by test | yes, by test | |
| Lamp on a work | no | no | yes | yes | |
| Deep zoom with scale bar | yes | yes | a close look with a scale bar | yes | |
| Works' text in Hindi and Bengali | yes | yes | yes, as drafts until a native reader has seen them | yes, checked by a native reader | |

## Place

| Area | Cloth | Clay | Stone | Bar | Yours |
|---|---|---|---|---|---|
| Spaces | five wings, 62 × 53 m | 15 | 21 | by the plan skill | |
| Hours of the day | 5 | 5 | 3 | 3 real suns, or more | |
| Weather | no | rain | rain | one that suits the craft | |
| Sounds | synthesised | synthesised, music | 28 files and synthesised | recorded in a real workshop | |
| Living things | swaying cloth | trees, lamps | birds, dust, cloth, water | at least three | |
| Places out of reach | none | 3 rides | climb, swim, rim | one surprise | |
| Seats, signs | yes | yes | no | yes | |

## To do

| Area | Cloth | Clay | Stone | Bar | Yours |
|---|---|---|---|---|---|
| Demonstrations of the craft | workshop scene | wheel scene | 6 | every stage of the craft | |
| Things to do by hand | print studio | wheel, switched off | 5 games | 5, true to the craft | |
| Passport | no; trail | 16 stamps | 33 seals, 12 marks | 33 | |
| Guided tour on foot | yes | yes, 6 chapters | 35 stops on foot, and a film | tour and film | |
| Moments to play again | no | 13 | 7 | 10 | |
| Visitors' own works on a wall | yes | off, with the wheel | **no** | yes, approved first | |
| Theatre | yes | yes | **no** | yes, with real film | |

## Together, shop, staff

| Area | Cloth | Clay | Stone | Bar | Yours |
|---|---|---|---|---|---|
| Presence and live tours | up to 40 seen | up to 40 | lights, tours | tours with voice | |
| VR and AR | yes | yes | yes, emulator only | worn and tried on real devices | |
| Bazaar | shop room | shop room | listings, basket, orders | one real order made | |
| Staff tools inside the museum | yes | yes | **no** | yes | |
| Heat map of visits | yes | yes | yes | yes, and used | |

## Access and trust

| Area | Cloth | Clay | Stone | Bar | Yours |
|---|---|---|---|---|---|
| Languages of the interface | 3 | 3 | 3 | 3, checked by native readers | |
| Contrast, large text, reduced motion | yes | yes | yes | yes | |
| Sound captions | no | yes | film only | yes | |
| Unit test files | 18 | 30 | 65 | 65, and every rule here that can be tested | |
| Robot walk and play after release | no | no | yes | yes | |
| Pictures compared in checks | code ready, no baselines | same | none | baselines committed | |
| Home page: every room and feature has a real picture | check | 15 rooms | 13 rooms | a test proves it | |

## Before you say "done"

- [ ] The hand test in `interaction.md` passes on mouse, phone and keys.
- [ ] Somebody has looked at a picture of every room in every hour.
- [ ] Somebody has looked at every work close up.
- [ ] A person outside the team walked for ten minutes without help.
- [ ] Every row has a fact in the last column.
- [ ] Every row that is worse than an older museum is fixed, or the owner has accepted it.
