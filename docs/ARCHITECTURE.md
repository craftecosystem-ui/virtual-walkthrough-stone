# The new plan

> Written on 23 December 2026 and kept as it was. The plan has been built and has been online since 25 December 2026. What stands today is in `src/stone/world/plan.ts` and
> [MUSEUM.md](MUSEUM.md#the-building); where it differs from this proposal is in [PLAN.md](PLAN.md). *Today* below means the museum before.

Approved by the owner on 23 December 2026 and being built in stages. Until a stage is live, the museum still runs on `src/stone/world/plan.ts`; the numbers of the proposal are in
`scripts/architecture/design.mjs`, are tested by `check.mjs` (and stage by stage by `stages.mjs`) and drawn by `draw.mjs`, and every figure below comes from one of the two or is marked as an estimate.

**The museum as it stands:** [floor plan](architecture/plan-live.png) ([SVG](architecture/plan-live.svg)), drawn from `src/stone/world` by `npx tsx scripts/architecture/live.ts`:
21 places on three drawings, 201 stands for 186 works, 114 straight flights in the Descent (30, 30, 28, 14 and 12 from the top terrace down) and eight turning stairs.
The script also draws the [small rooms enlarged](architecture/plan-live-details.png) and the [visitor's map](architecture/map-live.png). Run it again when the plan changes, and take
each PNG from its SVG in a browser window of the size the script prints.

The side views as built, A–A to G–G, are drawn by `npx tsx scripts/architecture/live-sections.ts`: the cut rock from the plan and the finished stone in `public/world/touch.bin`, what is seen
beyond the cut from that stone alone, every height and length from the plan's own numbers. It writes the SVG and the PNG, and names any label that touches another. The lines of the
cuts are in `scripts/architecture/section-lines.ts`. Every drawing is shown on one page, [DRAWINGS.md](DRAWINGS.md).

![Floor plan of the museum as it stands, north at the top, with the Upper Walk and the Rim beside the ground](architecture/plan-live.png)

[![Long section A–A of the museum as it stands, looking west: the Cleft goes down to the court, where the tower stands 34.7 metres to its gilded tip; then the Hall of Pillars under its dome, the Descent with its water 14.2 metres below the floor, and the great fall behind it](architecture/section-long-live.png)](architecture/section-long-live.png)

[![Two cross sections of the museum as it stands, looking north. B–B: the White Gallery, the court with the tower and the Sanctum in it, and the Nave. C–C: the Nine Cells, the Descent under the great fall, the Gallery of Reliefs and the Court of the Colossus](architecture/section-cross-live.png)](architecture/section-cross-live.png)

Two more sheets, as built: [D–D and E–E](architecture/section-north-live.png), the northern rooms; [F–F and G–G](architecture/section-south-live.png), the southern rooms.

**The design:** the drawings in this table, and all that follows on this page, are the proposal of 23 December 2026. In it the tower is 32.9 m high to its tip; it was built 34.7 m.

| Drawing | |
|---|---|
| [Plan at eye level](architecture/plan.png) ([SVG](architecture/plan.svg)) | with the Upper Walk in the corner and the section lines A, B, C |
| [Long section A–A](architecture/section-long.png) ([SVG](architecture/section-long.svg)) | from the cleft to the fall, looking west |
| [Cross sections B–B and C–C](architecture/section-cross.png) ([SVG](architecture/section-cross.svg)) | the tower and the Nave; the well, the reliefs and the Colossus |
| [Today and proposed, one scale](architecture/now-and-new.png) ([SVG](architecture/now-and-new.svg)) | |
| [The same plan as the museum's own map](architecture/map.png) ([SVG](architecture/map.svg)) | in the colours of `Map.tsx` |

The drawings on one page: [architecture/index.html](architecture/index.html) (open it in a browser).

## The idea: Meru and its reflection

**One star is cut twice on one line: once round a tower that stands 33 m high, once down into the ground, 20 m to the bed of the water.**
The figure is a square turned about its own centre. Four turns make the court, two make the moat, and two make the well. Between the star that stands and the star that sinks is a
round hall of sixty-four pillars under a stepped dome. A visitor walks sunwise round the first, through the hall, and sunwise round
the second: a figure of eight, with the dome where the two rings cross. Rooms hang on the two rings, so there is always a way on,
and each great thing is hidden until its own door.

The same rule draws the plan (a turned square), the section (up as down) and the walk (round, through, round). Today's plan is
rooms threaded on two straight lines. That is what makes it simple: eight places can only be left by the way one came in, and
81 % of the length of the walls runs due north or due east.

## In numbers

`npx tsx scripts/architecture/score.mjs`. Clay is the previous walkthrough.

| | Clay | Stone today | Proposed |
|---|---:|---:|---:|
| Named spaces | 14 | 13 | **21** |
| Floor, m² | 2,349 | 17,836 | **24,549** |
| Walk through all of it, m | 239 | 861 | **1,654** |
| Loops (two rooms joined counted once) | 7 | 0 | **10** |
| Dead ends | 4 | 8 | **0** |
| Levels one walks on | 1 | 2 | **4** |
| Distinct shapes of room | 7 | 5 | **14** |
| Spaces open to the sky | 3 | 4 | **8** |
| Longest view, m | 87 | 183 | **146** |
| Usual longest view from a spot, m | 41 | 104 | **74** |
| Curved share of the walls | 66 % | 19 % | **61 %** |
| Walls on the two main axes | 12 % | 81 % | **11 %** |
| Stands for works | 38 | 161 | **190** |

How they were counted: routes are the guided tour's stops (clay), the film's stops on the ground (stone today) and the walk below
(proposed), each measured in straight pieces. Clay's upper places are ridden to, not walked. Its doors were read by hand from its layout file. The
nine cells, 3 m deep, are counted as alcoves and not as dead ends. Clay still has slightly more curve in its walls.

The table is the proposal as it was approved. The collection has grown since: there are 201 stands now, and 186 works on them (`tests/unit/stone-collection.test.ts` counts them); fifteen stands are left free.

## Plan and sections

Metres; x east, z south, y up. All three centres lie on x = 0.

| Part | Centre (x, z) | Size |
|---|---|---|
| Court of the Monolith | 0, −4 | sixteen-pointed star, 42 to the points, 35.7 to the folds, walls 36 high |
| Moat and tower | 0, −4 | eight-pointed star, 15 and 10.5 to the sides of its squares; tower 18 × 18, 32.9 high, one piece with the floor |
| The Ambulatory | 0, −4 | ring, radius 43.5 to 49.5, 6.4 high |
| The Upper Walk | 0, −4 | the same ring at +8.2, 5.6 high, a balcony at fourteen points of the star |
| Hall of Pillars | 0, −83 | radius 27, 11 high; pillars 12 + 20 + 32 on radii 8.8, 15.4, 22.2; dome 16.2 across, crown at 17.6 |
| Court of the Morning, Court of the Moon | either side of the hall | crescents 30 to 50 from its centre, open to the sky |
| The Descent | 0, −154 | terrace radius 35, cloister to 41; star 30 to the points, five tiers of 3 m, water at −14.2, bed at −20; the fall comes over at +46 |
| The Nave | x 52 to 108, z −20 | 56 × 14.8, crown 14.9 |
| The White Gallery | on the court's centre | crescent 55.5 to 68.5, 250° to 300°, 10 high; rotunda 20 across |
| Workshop, Bazaar | 125° and 235° from the court | 36 × 16 each, 8.6 high, turned to face the tower |
| Gallery of Reliefs | on the well's centre | crescent 45 to 57, 40° to 112°, nine flat bays; 8.6 high |
| Dark Room | 49, −113 | octagon 10 across, 5 high |
| Court of the Colossus | x 58 to 98, z −113 | 34 × 28 and a niche 19 high; figure 15 on a base of 1.6 |
| Star Chamber | −51.7, −129.9 | radius 12, dome to 12.6 |
| The Rim | x 9 to 33, z 40 to 58 | terrace at +43, where it is now |

`check.mjs` finds: rock between any two rooms at least 1.2 m; rock overhead at least 2 m; every step 0.18 m or less in the turning
stairs; all doors reach the rooms they join and cross no other. **The plan holds.**

## The walk

1. **The cleft.** As now: a winding cut, the light far ahead. A balcony of the Upper Walk crosses overhead. One sees people up there before one knows how to get there.
2. **The threshold.** The roof comes down to 6.4 m for the width of the Ambulatory. Then the court: 36 m of wall folding away on both sides, the tower in the middle on its star of water. The map of India and the partners' slab stand left and right behind one's shoulders and are met on turning round.
3. **The bridge and the sanctum.** Straight on, into the dark. A hidden stair behind the sanctum goes up inside the tower to its balcony.
4. **Sunwise, by the south-west.** The Ambulatory curves, so one sees some twenty metres ahead and a slice of the court at every point of the star. **The Bazaar**, then the **Lotus Court** and its light, then **the White Gallery**, whose far end is out of sight until the rotunda closes it.
5. **Court of the Moon.** Out of the rotunda into the open: a crescent of water against the hall's outer wall, with pierced screens in it.
6. **Hall of Pillars, from the side.** From white light into dark. Rings of pillars open and close as one moves; the dome rises only over the middle. North, a screen shows light and lets water be heard but not seen.
7. **The Descent.** Round the screen: the ground falls away in a star and the fall comes down opposite. This is the long section's whole height in one view, −20 to +46.
8. **Round the well, sunwise.** The Star Chamber, the nine cells, behind the fall (a stair there climbs to the ledge one can dive from), and out to the Gallery of Reliefs.
9. **Reliefs, dark, giant.** A curved wall of stories, always turning; a low octagon with almost no light; a door; the Colossus in full sun.
10. **Court of the Morning**, back along the hall's other side, and the **Nave**, the one long straight room, kept straight so that the evening light can run the length of it. Its new door leads to **the Quarry**, where the rock still shows how blocks were taken out, and on to **the Workshop**, where they are worked.
11. **The Upper Walk.** By any of four stairs. Round again at +8.2, over the cleft, across one bridge to the tower. From here two stairs climb to **the Rim** and the figure is seen whole.

1,184 m below and 463 m above. Anyone in a hurry can go south to north through the middle in 280 m, as today.

## Where it comes from

Only what the linked pages say is claimed. No building is copied.

| Taken | From |
|---|---|
| A tower freed from the rock from above, a court with storeyed arcades round it, bridges in the air | [Kailasa, Ellora](https://en.wikipedia.org/wiki/Kailasa_Temple,_Ellora): cut downwards, court 82 × 46 m, three-storeyed arcades, bridges that have fallen |
| Shrine, pillared hall and stepped tank on one line | [Sun Temple, Modhera](https://en.wikipedia.org/wiki/Sun_Temple,_Modhera) |
| A star from a turned square | [Doddabasappa, Dambal](https://en.wikipedia.org/wiki/Doddabasappa_Temple): 24 points, “obtained by rotating a square about its centre”; [Bhumija towers](https://en.wikipedia.org/wiki/Bhumija) |
| Walking sunwise round a star, cells round the court | [Somanathapura](https://en.wikipedia.org/wiki/Chennakesava_Temple,_Somanathapura), [parikrama](https://en.wikipedia.org/wiki/Parikrama) |
| Crossing stairs on every face of a well | [Chand Baori](https://en.wikipedia.org/wiki/Chand_Baori): 3,500 steps, some 30 m deep; [Rani ki Vav](https://en.wikipedia.org/wiki/Rani_ki_Vav); [Adalaj](https://en.wikipedia.org/wiki/Adalaj_Stepwell), whose stairs meet under an octagon |
| A round rock-cut hall with a ring of pillars under a dome | [Tulja Caves, Junnar](https://en.wikipedia.org/wiki/Tulja_Caves) |
| A stepped dome with a hanging pendant; a forest of pillars | [Vimal Vasahi](https://en.wikipedia.org/wiki/Vimal_Vasahi), [Dilwara](https://en.wikipedia.org/wiki/Dilwara_Temples), [Ranakpur](https://en.wikipedia.org/wiki/Ranakpur_Jain_temple) |
| A nave lit from one great window toward a stupa | [Karla](https://en.wikipedia.org/wiki/Karla_Caves) |
| Cells on a ring | [Chausath Yogini, Mitaoli](https://en.wikipedia.org/wiki/Chausath_Yogini_Temple,_Mitaoli) |
| Stone walkways to a single centre | [Fatehpur Sikri](https://en.wikipedia.org/wiki/Fatehpur_Sikri), the Diwan-i-Khas |

## Everything of today, and where it goes

Nothing is taken out. Names in code (`cleft`, `hall-w3`, `making-jali` …) stay, so links, printed QR labels, stamps, favourites, translations and
the studio's records go on working.

### The thirteen places

| Today | In the new plan | What becomes better | Ways in |
|---|---|---|---|
| The Cleft | same cut, same length | a balcony crosses it; it ends in shade, not at once in the court | 1 → 1, the entrance |
| Court of the Monolith | same centre, square to star | 32 folded walls catch 32 different lights; fourteen portals; 36 m high still, and taller to the eye because one enters it from under 6.4 m | 7 → 15 |
| The Sanctum | untouched, in the same tower | a stair behind it, up into the tower | 1 → 2 |
| Hall of Pillars | 54 × 54 square to round, 54 across | still 64 pillars, eight light wells and pierced screens, now with a real sky behind the screens; rings and a dome | 2 → 4 |
| The Nave | moved, same size, still due east | the line of the evening sun misses the tower by 3.3 m (today the tower stands in it); a second door by the stupa | 1 → 2 |
| The White Gallery | straight to curved, with its rotunda | one sees the next work, not all thirty at once; doors to two courts and the Bazaar | 1 → 5 |
| The Workshop | same size, turned to the tower | opens to the Quarry | 1 → 2 |
| The Bazaar | same size, turned to the tower | opens to the Lotus Court and the White Gallery | 1 → 3 |
| The Descent | square to star, same depth | stairs on all sixteen faces, a cloister all round, the way behind the fall is part of the circuit | 3 → 15, cells included |
| Gallery of Reliefs | straight to curved, all sixteen panels unchanged | nine flat bays a side, two of them doors: sixteen panels, each met alone | 2 → 3 |
| Court of the Colossus | larger, same figure | found through the Dark Room; the evening sun reaches the feet (today nothing below 10.2 m is lit) | 1 → 2 |
| The Star Chamber | moved, same room | the same midday beam on the same sun god; a second door to the Court of the Moon | 1 → 2 |
| The Rim | same place | can be climbed on foot, up one stair and down another; today's door stays for those who want to be there at once | 1 → 2 |

### Features

| Today | In the new plan |
|---|---|
| Moat, wading and swimming | an eight-pointed star of the same depth and width; the mason's mark under water stays in it |
| Bridge over the moat | where it is |
| Two thin falls and their bowls | one step in from the two folds either side of the north point, within a metre of where they are |
| The great fall, the ledge, the way behind, the dive | same height and ledge; lip to deep water 20.8 m, as today; the water still runs from the terrace into the pool |
| Pool: swimming, diving, fish, light on the bed | same surface and bed; star-shaped |
| Map of India with its states | on the flat, north-facing wall left of the entrance (9.85 m for a map 8.4 m wide). **The outline is `indiaGeometry.ts`, not redrawn, not touched** |
| Both logos | on the partners' slab, on the matching wall right of the entrance |
| Six demonstrations | the Workshop, same order: splitting, figure, screen, lathe, inlay, gold |
| Five games | Carve in the Workshop, The Mason's Eye in the court, Mend in the Nave, The Inlay Table in the rotunda, Where in the World on the well's terrace |
| Market desk, counter, dyed cotton | the Bazaar, moving with it |
| Twelve masons' marks | one in each place it has now; those in moved rooms move with them |
| Lamps, standing flames, hanging lamps, diyas | same number; diyas follow the edge of the moat and the tiers |
| Seals, passport, 25 stamps | tied to names, not to places: unchanged. New places may add seals later |
| Film | all its stops re-placed; the script keeps every line but “thirteen places” |
| Five named moments | re-placed: arrival, pigeons, nave, fall, rim |
| Links to a work, room, thing to do | tied to names: unchanged. A shared *spot* (`?at=x,z`) is a coordinate: old ones are sent to the nearest floor of the same room by a small table |
| Pigeons, flocks, fish, plants, rain, wet stone, sun and hour, lamp, photograph, tours, presence, VR, AR, guest book, studio | no feature depends on the shape of a room except where [listed below](#what-assumes-rectangles) |

### The 161 stands and twelve stations

This is the move from the old rooms to the new ones, as it was approved. The forty stands that came later are not in the list; `src/stone/world/collection.ts` says what stands where today.

Same names, same number, none closer to a neighbour than 1.7 m, clear of walls, doors, pillars and water. Twenty-nine new stands: nine cells, five in
the Quarry, six in the two moon courts, nine on the Upper Walk. The list was written by `npx tsx scripts/architecture/places.mjs`. The names of works are those the museum opens with; the studio may since have moved some.

<details><summary>Every stand, the work on it, and where it goes</summary>

<!-- places -->
| Stand | Work | Today: x, z | Proposed: x, z |
|---|---|---|---|
| sanctum-1 | Durga Slaying Mahisha | 0.0, -5.9 | 0.0, -5.9 |
| court-axis | Nandi | 0.0, 20.5 | 0.0, 24.0 |
| court-sw | Stone Lion, Tomb of King Seongdeok | -20.0, 20.0 | -20.0, 20.0 |
| court-se | Stone Guardian, Tomb of King Seongdeok | 20.0, 20.0 | 20.0, 20.0 |
| court-nw | Stone Official, Tomb of King Seongdeok | -20.0, -29.0 | -20.5, -28.0 |
| court-ne | Zodiac Deity, Tomb of King Seongdeok | 20.0, -29.0 | 20.5, -28.0 |
| cloister-w1 | Human-Headed Winged Lion | -32.5, -32.3 | -9.4, -51.5 |
| cloister-e1 | Dancing Ganesha | 32.5, -32.3 | 9.4, -51.5 |
| cloister-w2 | Pictish Cross Slab, Logierait | -32.5, -19.5 | -40.2, -30.9 |
| cloister-e2 | Column Base with Dancers | 32.5, -19.5 | 40.2, -30.9 |
| cloister-w3 | Runic Stone | -32.5, 11.8 | -47.5, -13.2 |
| cloister-e3 | One-Faced Linga | 32.5, 11.8 | 47.9, -10.7 |
| cloister-w4 | Khachkar | -32.5, 24.6 | -46.8, 8.5 |
| cloister-e4 | Vishnu | 32.5, 24.6 | 46.8, 8.5 |
| hall-axis-1 | Model of a Shiva Temple | 0.0, -60.0 | 0.0, -83.0 |
| hall-axis-2 | Buddha Teaching | 0.0, -78.0 | 0.0, -95.1 |
| hall-axis-3 | Nandi | 0.0, -69.0 | 0.0, -70.9 |
| hall-w1 | Buddha Calling on Earth to Witness | -6.0, -55.0 | 19.5, -66.6 |
| hall-e1 | Drum Slab from Amaravati | 6.0, -55.0 | -19.5, -66.6 |
| hall-w2 | Relief from a Stupa Railing | -6.0, -67.0 | 14.3, -61.9 |
| hall-e2 | Veneration of the Buddha as a Fiery Pillar | 6.0, -67.0 | -14.3, -61.9 |
| hall-w3 | Gravestone of Abu’l Hasan Ali ibn Uthman | -6.0, -79.0 | 7.9, -58.7 |
| hall-e3 | Buddha and Mihrab | 6.0, -79.0 | -7.9, -58.7 |
| hall-w4 | Harihara | -6.0, -91.0 | 3.7, -101.4 |
| hall-e4 | Uma and Maheshvara | 6.0, -91.0 | -3.7, -101.4 |
| hall-ww1 | Ardhanarishvara, Kadasiddheshwara Temple | -25.7, -55.0 | 7.9, -107.3 |
| hall-ee1 | Doorway Carving, Durga Temple | 25.7, -55.0 | -7.9, -107.3 |
| hall-ww2 | Outer Wall, Bhoga Nandeeshwara Temple | -25.7, -73.0 | 14.3, -104.1 |
| hall-ee2 | Pillar, Bhoga Nandeeshwara Temple | 25.7, -73.0 | -14.3, -104.1 |
| hall-ww3 | Relief with Irises | -25.7, -91.0 | 19.5, -99.4 |
| hall-ee3 | Pillar, perhaps from a Jain Temple | 25.7, -91.0 | -19.5, -99.4 |
| hall-well-1 | Portable Buddhist Temple | -18.0, -72.0 | 10.4, -98.6 |
| hall-well-2 | Shiva with a Garland, under a Pair of Lovers | 18.0, -72.0 | -10.4, -98.6 |
| nave-n1 | The Great Departure | 45.4, -10.7 | 57.3, -26.7 |
| nave-s1 | Bas-relief, the Baphuon | 45.4, 2.7 | 57.3, -13.4 |
| nave-n2 | Head of the Buddha | 52.8, -10.7 | 64.8, -26.7 |
| nave-s2 | Harihara | 52.8, 2.7 | 64.8, -13.4 |
| nave-n3 | Buddha Draped in Robes Portraying the Realms of Existence | 60.2, -10.7 | 72.2, -26.7 |
| nave-s3 | Relief from the Bayon | 60.2, 2.7 | 72.2, -13.4 |
| nave-n4 | Head of the Buddha | 67.6, -10.7 | 79.6, -26.7 |
| nave-s4 | Section of a Portable Shrine | 67.6, 2.7 | 79.6, -13.4 |
| nave-n5 | Deified King | 75.0, -10.7 | 87.0, -26.7 |
| nave-s5 | Winged Atlas | 75.0, 2.7 | 87.0, -13.4 |
| nave-n6 | Ganesha | 82.3, -10.7 | 94.3, -26.7 |
| nave-s6 | Basin with Birds | 82.3, 2.7 | 94.3, -13.4 |
| nave-apse | Seated Buddha | 88.4, -4.0 | 100.4, -20.1 |
| marble-n1 | Reserve Head | -45.0, -9.9 | -64.1, 16.8 |
| marble-s1 | False Door of Ptahshepses | -45.0, 1.9 | -66.5, 7.0 |
| marble-n2 | Inscribed Block Statue | -53.0, -9.9 | -67.1, 2.8 |
| marble-s2 | Amun and Horemheb | -53.0, 1.9 | -67.4, -1.4 |
| marble-n3 | Senenmut and Nefrure | -61.0, -9.9 | -67.4, -5.6 |
| marble-s3 | Amenhotep III | -61.0, 1.9 | -67.1, -9.9 |
| marble-n4 | The Goddess Sekhmet | -69.0, -9.9 | -66.6, -14.1 |
| marble-s4 | Isis, Osiris and Horus | -69.0, 1.9 | -65.9, -18.2 |
| marble-n5 | Funerary Relief | -77.0, -9.9 | -64.9, -22.4 |
| marble-s5 | Tribute Bearer | -77.0, 1.9 | -63.6, -26.4 |
| marble-n6 | Torso of a Kouros | -85.0, -9.9 | -62.0, -30.3 |
| marble-s6 | Torso of Dionysos | -85.0, 1.9 | -60.3, -34.2 |
| marble-n7 | Marcus Aurelius | -93.0, -9.9 | -55.3, 8.3 |
| marble-s7 | The Empress Claudia Octavia | -93.0, 1.9 | -56.0, 4.4 |
| marble-dome | Male Figure | -109.0, -4.0 | -49.7, -44.3 |
| marble-d1 | Sarcophagus with the Life of Achilles | -113.6, 2.6 | -54.3, -41.1 |
| marble-d2 | Head of Herakles | -113.6, -10.6 | -54.3, -50.8 |
| marble-d3 | Cavalcade, North Frieze of the Parthenon | -117.0, -4.0 | -57.7, -44.3 |
| well-north | Colossal Head 6, San Lorenzo | -15.5, -166.0 | -16.5, -181.0 |
| well-w1 | Chalchiuhtlicue | -28.6, -120.0 | 25.9, -167.5 |
| well-e1 | Standing Man | 28.6, -120.0 | 27.8, -162.8 |
| well-w2 | Flying-Panel Metate | -28.6, -132.0 | 27.8, -145.2 |
| well-e2 | Moai | 28.6, -132.0 | 25.9, -140.5 |
| well-w3 | Hand Axe | -28.6, -144.0 | 13.5, -128.1 |
| well-e3 | Stone Bowl | 28.6, -144.0 | 8.8, -126.2 |
| well-w4 | Stećak | -28.6, -156.0 | -8.8, -126.2 |
| well-e4 | High Cross, Drumcliff South | 28.6, -156.0 | -13.5, -128.1 |
| court-w | Ram of Amun | -22.0, 8.0 | -27.0, 6.0 |
| court-e | Lion of Amenhotep III | 22.0, 8.0 | 27.0, 6.0 |
| hall-w5 | Yogini with a Jar | -12.0, -61.0 | 24.5, -90.0 |
| hall-e5 | Radha and Krishna in a Shrine (its second place) | 12.0, -61.0 | -24.5, -90.0 |
| hall-w6 | Dancing Shiva (its second place) | -12.0, -79.0 | 24.5, -76.0 |
| nave-n7 | Feline Head with Horns and a Trunk | 56.5, -10.7 | 68.5, -26.7 |
| nave-s7 | The Birth of the Buddha | 56.5, 2.7 | 68.5, -13.4 |
| nave-n8 | Stele with a Buddha and Two Bodhisattvas | 71.3, -10.7 | 83.3, -26.7 |
| nave-s8 | Stele with Shakyamuni and Bodhisattvas | 71.3, 2.7 | 83.3, -13.4 |
| marble-n8 | Saluting Protective Spirit | -49.0, -9.9 | -56.0, -12.4 |
| marble-s8 | Statue of Gudea | -49.0, 1.9 | -55.4, -15.8 |
| marble-n9 | Kandila | -57.0, -9.9 | -54.5, -19.1 |
| marble-s9 | Cinerary Box | -57.0, 1.9 | -53.5, -22.4 |
| marble-n10 | Female Figure | -65.0, -9.9 | -52.3, -25.7 |
| marble-s10 | Inkwell | -65.0, 1.9 | -50.9, -28.8 |
| marble-n11 | Floor in Cut Marble | -73.0, -9.9 | -60.9, 7.8 |
| marble-s11 | Cylindrical Jar | -73.0, 1.9 | -61.7, 2.5 |
| marble-n12 | Capital of the Sirens | -81.0, -9.9 | -61.7, -10.5 |
| marble-s12 | Mourner from the Tomb of Philip the Bold | -81.0, 1.9 | -60.6, -16.9 |
| marble-n13 | Palette in the Form of a Fish | -89.0, -9.9 | -59.1, -22.6 |
| marble-s13 | Grave Stele of Sharah | -89.0, 1.9 | -57.1, -28.2 |
| well-w5 | Lintel 24, Yaxchilan | -28.6, -129.0 | -25.9, -140.5 |
| well-e5 | Yoke with Intertwined Serpents | 28.6, -129.0 | -27.8, -145.2 |
| well-w6 | Hacha in the Form of a Head | -28.6, -138.0 | -27.8, -162.8 |
| well-e6 | Hacha in the Form of a Skull | 28.6, -138.0 | -25.9, -167.5 |
| well-w7 | Fragment of a Stela | -28.6, -150.0 | 34.1, -173.7 |
| well-e7 | Tenon Head | 28.6, -150.0 | 37.5, -166.2 |
| well-s1 | Carved Stone Ball | -14.0, -109.4 | 39.2, -158.1 |
| well-s2 | Boat-Shaped Battle Axe | 14.0, -109.4 | 36.5, -139.2 |
| well-n2 | Rotary Quern | 15.5, -166.0 | 16.5, -181.0 |
| bazaar-n1 | Ganesha under an Arch | -44.5, 12.2 | -50.9, 23.5 |
| bazaar-s1 | Dancing Shiva | -44.5, 25.6 | -43.3, 34.5 |
| bazaar-n2 | Ganesha beneath a Leaf Canopy | -50.5, 12.2 | -55.9, 26.9 |
| bazaar-s2 | Buddha Touching the Earth | -50.5, 25.6 | -48.2, 37.9 |
| bazaar-n3 | Ganesha at a Tablet | -56.5, 12.2 | -60.8, 30.4 |
| bazaar-s3 | Ganesha in Red Stone | -56.5, 25.6 | -53.1, 41.4 |
| bazaar-n4 | Buddha in Meditation | -62.5, 12.2 | -65.7, 33.8 |
| bazaar-s4 | Ganesha on a Lotus Base | -62.5, 25.6 | -58.0, 44.8 |
| bazaar-n5 | Reclining Ganesha | -68.5, 12.2 | -70.6, 37.3 |
| bazaar-s5 | Elephant in Openwork | -68.5, 25.6 | -62.9, 48.2 |
| bazaar-n6 | Owl in Openwork | -73.5, 12.2 | -74.7, 40.1 |
| bazaar-s6 | Peacock | -73.5, 25.6 | -67.0, 51.1 |
| hall-w7 | Shiva | -12.0, -67.0 | 15.6, -93.4 |
| hall-w8 | Ganesha under an Arch (its second place) | -12.0, -85.0 | -15.6, -93.4 |
| hall-w9 | Rahu | -18.0, -61.0 | 18.4, -86.7 |
| hall-w10 | Ravana Shaking Mount Kailasa | -18.0, -85.0 | -18.4, -86.7 |
| cloister-w5 | Two Persian Courtiers | -32.5, -25.9 | -31.1, 33.1 |
| cloister-w6 | Mycenaean Grave Stele | -32.5, -13.1 | -18.5, 40.7 |
| cloister-w7 | Mihrab | -32.5, 31.7 | -9.4, 43.5 |
| well-w8 | Stone Lantern | -28.6, -113.7 | 31.9, -130.8 |
| well-w9 | Capital of the Musicians | -28.6, -162.3 | 25.3, -123.8 |
| hall-e7 | Mother Goddess | 12.0, -67.0 | 18.4, -79.3 |
| hall-e8 | Ganesha beneath a Leaf Canopy (its second place) | 12.0, -85.0 | -18.4, -79.3 |
| hall-e9 | Ganesha, Hoysaleswara Temple | 18.0, -61.0 | 15.6, -72.6 |
| hall-e10 | Throne of the Buddha | 18.0, -85.0 | -15.6, -72.6 |
| cloister-e5 | Sati Stone | 32.5, -25.9 | 31.1, 33.1 |
| cloister-e6 | Kaliamman | 32.5, -13.1 | 18.5, 40.7 |
| cloister-e7 | Platform with the Buddha’s Feet | 32.5, 31.7 | 9.4, 43.5 |
| well-e8 | Ntadi, the Thinking Chief | 28.6, -113.7 | 17.3, -118.6 |
| well-e9 | Tall Vessel with Two Handles | 28.6, -162.3 | -17.3, -118.6 |
| hall-e6 | Krishna with the Flute (its second place) | 12.0, -79.0 | -24.5, -76.0 |
| bazaar-c1 | Radha and Krishna in a Shrine | -53.5, 18.9 | -54.5, 34.1 |
| bazaar-c2 | Krishna with the Flute | -63.5, 18.9 | -62.7, 39.9 |
| cloister-w8 | Caryatid from the Erechtheion | -32.5, 5.2 | -19.7, -48.2 |
| well-s3 | Vessel in the Form of a Fish | -20.0, -109.4 | -25.3, -123.8 |
| well-s4 | Face Cemí | 20.0, -109.4 | -39.0, -148.5 |
| workshop-n1 | Reclining Ganesha (its second place) | 43.9, 12.2 | 50.5, 23.1 |
| workshop-n2 | Ganesha at a Tablet (its second place) | 53.0, 12.2 | 57.9, 28.4 |
| workshop-n3 | Ganesha in Red Stone (its second place) | 63.0, 12.2 | 66.1, 34.1 |
| workshop-s1 | Ganesha on a Lotus Base (its second place) | 48.5, 25.6 | 46.5, 36.8 |
| workshop-s2 | Buddha Touching the Earth (its second place) | 57.5, 25.6 | 53.9, 41.9 |
| workshop-s3 | Buddha in Meditation (its second place) | 68.5, 25.6 | 62.9, 48.2 |
| rim-1 | Elephant in Openwork (its second place) | 12.5, 56.0 | 12.5, 56.0 |
| rim-2 | Peacock (its second place) | 21.0, 56.0 | 21.0, 56.0 |
| rim-3 | Owl in Openwork (its second place) | 29.5, 56.0 | 29.5, 56.0 |
| bazaar-c3 | Durga Slaying Mahisha (its second place) | -58.5, 18.9 | -58.6, 37.0 |
| frieze-c1 | Base with the Signs of Dionysos | 50.0, -124.5 | 43.3, -181.0 |
| frieze-c2 | Stele with Shakyamuni and Maitreya | 62.0, -124.5 | 49.5, -166.3 |
| frieze-c3 | Attic Sarcophagus with Amazons | 74.0, -124.5 | 51.0, -155.8 |
| star-c | Teocalli of the Sacred War | -54.0, -124.5 | -51.7, -129.9 |
| star-1 | Sol, the Sun God | -49.3, -133.3 | -47.0, -138.7 |
| star-2 | Sundial in the Form of a Bull’s Head | -47.1, -116.8 | -44.8, -122.3 |
| star-3 | Thoth as a Baboon | -55.1, -134.7 | -52.7, -140.2 |
| star-4 | Stela of Wahibre | -55.1, -114.3 | -52.7, -119.7 |
| star-5 | Cancer | -62.3, -130.6 | -60.0, -136.0 |
| star-6 | Monumental Scarab | -62.3, -118.4 | -60.0, -123.9 |
| star-7 | The Aztec Calendar Stone | -64.1, -126.6 | -61.7, -132.1 |
| star-8 | Aquarius | -64.1, -122.4 | -61.7, -127.8 |
| making-quarry | Splitting the rock | 48.0, 14.0 | 52.8, 27.0 |
| making-figure | Block to figure | 58.0, 14.0 | 61.0, 32.7 |
| making-jali | The pierced screen | 68.0, 14.0 | 69.2, 38.4 |
| making-lathe | The turned vessel | 52.0, 23.8 | 50.4, 37.3 |
| making-inlay | Stone set in stone | 63.0, 23.8 | 59.4, 43.6 |
| making-gold | Gold set in stone | 44.6, 23.8 | 44.4, 33.1 |
| game-carve | Carve | 73.2, 21.5 | 69.1, 47.6 |
| game-hunt | The Mason’s Eye | 7.0, 31.0 | 7.0, 27.0 |
| game-mend | Mend | 82.6, -1.4 | 94.6, -17.5 |
| game-inlay | The Inlay Table | -105.2, -0.2 | -45.9, -40.5 |
| game-atlas | Where in the World | 7.5, -109.0 | 12.0, -124.3 |
| market-desk | The Bazaar | -73.4, 18.9 | -70.8, 45.6 |
<!-- /places -->

</details>

## What is new

The Ambulatory, the Upper Walk, the Court of the Morning, the Court of the Moon, the Quarry, the Lotus Court, the Nine Cells, the Dark Room.
They are not rooms added for their own sake: three give the closed rooms a second door and daylight, two make the rings, one holds a view back.

## How light falls

- **Midday** (208°, 47.9° high; 51° in the long section). Half the folds of the court are lit and half in shade, in turn. A disc 3 m across lands on the sun god in the Star Chamber. In the hall eight shafts fall between the rings of pillars.
- **Evening** (due west, 19.1°). It comes over the court's west wall and lights the east folds from 6.3 m up, crosses the Upper Walk and enters the Nave's window. The beam that reaches the stupa runs at 7.2°, as today: it is painted light, not the sun's true height, and should be called that. In the north the skin of the mountain is cut away west of the Colossus along the sun's own line, which clears the figure's feet by 0.2 m.
- **Between.** Every bright court is entered through something low and dark: 6.4 m in the ring, 5 m in the Dark Room, 4.6 m in doors.
- **Night.** As today: the tower's lamps, the diyas on the tiers.

## Realism

Looking at the present pictures of the hall, the nave, the marble and the court, five things look drawn rather than carved: edges as sharp as paper, light stored only at corners
of triangles so that it runs in streaks and stops short of the floor, one texture repeated like wallpaper, gold lines round every arch, and
identical copies side by side. None of the five is cured by a new plan. They are cured by the following.

### 1. Carving as geometry and relief

- **Source.** Bands for pillars, brackets, door frames and ceilings are taken from scans we already show and may use: a [9th-century pillar](https://sketchfab.com/3d-models/free-3dscan-9th-century-pillar-f16d9708a3d84c0d8c36376dc176a9af), a [9th-century temple wall](https://sketchfab.com/3d-models/free-3d-scan-of-9th-century-temple-outer-wall-7ad2f66af45544deaa9465b678bc9f56) and a [6th-century entrance](https://sketchfab.com/3d-models/free-3d-scan-6th-century-entrance-carving-3564f6ae12d440f28195fe7792fdad44) (all Akhanda Setu), a [column base from Gujarat](https://sketchfab.com/3d-models/column-base-gujurat-western-india-937a401d910b43f99d906c37661ac42f) (Thomas Flynn), a [marble temple pillar](https://sketchfab.com/3d-models/india-marble-temple-pillar-ff71713f803d4fa68d2aa6d0f5b6e4b9) (artfletch), all CC BY 4.0 and credited on `/credits`; and, CC0, a [rail from Bharhut](https://sketchfab.com/3d-models/a-fence-rail-from-bharhut-3d4642b8f12d4b10a2bcd9717506a98c) and a [relief of irises](https://sketchfab.com/3d-models/relief-with-a-floral-decoration-c-1700-f00af376b5214281b66b848fc4978d5f). `reliefs.mjs` and `reliefs.py` already turn a scan into heights for the sixteen panels; the same tool cuts the bands. The dancer of the Workshop, half freed from the end wall and shown at four stages of the work, comes from the column base too (`scans.py --free`, `kit/dancer.mjs`); her foot, broken off the original, was made good. The stories of the Nave (the departure and the birth of the Buddha, the wheel of the law) lie on the wall in shallow relief, and over their flat likeness the chief persons stand in the round, their edges cut back behind them to the ground (`tales.py`, `kit/tales.mjs`, `kit/round.mjs`). Works shown by permission only are never used for this.
- **Mouldings** have real profiles (foot, torus, neck, cushion, bracket), swept round each pillar's own plan.
- **Wear.** Every free edge is rounded, 6 to 20 mm, more at hand height and on steps, and chipped by noise that depends on the place, not on the object. Flat faces are uneven by 2 to 5 mm over half a metre, as hand-dressed stone is.
- **No two alike.** Eight pillar types and twenty-four band pieces, dealt so that neighbours differ, with wear made after placing. A mirrored door frame gets two different sides.
- **Distance.** Three levels: carved mesh (a pillar 14,000 triangles) within about 8 m; its simplification (3,000) to about 25 m; profile only (900) beyond. The detail left out of a level is in its height and normal map, made from the same mesh, and levels dissolve into one another over a metre. Accept a level only when pictures at the change-over differ by no more than the picture noise of the photograph mode.

**For the next stone: tiny facets on the pilasters.** Walking towards the Court's pilaster at 14.3, -42.1 by day (from 19.9, -46.8), one sees single light points come and go on its narrow carved face: about 48 in a picture on a strip 14 points wide, 15 of them new at every 4 cm, most of them weak. Measured on the Radeon, Medium, 94 pictures. The sun makes them (2 of 49 are left without it), not the sheets, the grain or the mirror: facets of the relief that are smaller than a point of the picture and face the sun, while the face around them is only grazed by it. Leaving out or softening the sun on grazed faces in the stone's program takes away only the weak ones. The stone's makers should join or round such facets on faces the sun grazes (a point of the picture is about 10 mm wide there; which size is enough has not been tried), and the same walk should then be looked at again (`here/specks`, `scripts/look/specks.mjs`).

### 2. Light per texel

Today light is stored at 1.32 million points, the corners of triangles; between two corners it can only fade evenly. **Recommended: light maps for all fixed surfaces, made by the tracer we have.**

- **What is stored**: the same four parts as now, so any hour can still be shown: sky, day-sun bounce, evening bounce, lamps, one byte each in one texture. A second texture holds near occlusion and the main direction the light comes from, without which carving looks flat. The sun itself stays a live shadow.
- **How fine**: 5 cm on floors and the lowest 2.5 m of walls, 10 cm to 4.5 m and on low ceilings, 25 cm above.
- **Unwrapping**: `geometry.mjs` makes everything out of patches that are already laid out in two directions, so each patch is its own flat piece and nothing has to be cut open. [xatlas](https://github.com/jpcy/xatlas) (MIT) packs pieces it is given. Two texels of margin; edges shared by two patches are averaged so no seam shows. Repeated pillars share one layout and each has its own place in the sheet.
- **Bake**: keep `bake.mjs`, its rays and its bounces, with points taken from texels in place of corners. No new renderer and no graphics chip, so it runs on the ordinary GitHub machines.
- **File**: [Basis Universal](https://github.com/BinomialLLC/basis_universal) (Apache 2.0), unpacked in the browser into the format the graphics chip reads. [About 86 % of browsers](https://web3dsurvey.com/webgl2) offer BPTC, and phones usually ASTC; a device with neither gets half-size sheets uncompressed.
- **Pieces that move** and the sculptures keep today's probes.

Not recommended: more triangles for light's sake (four corners per 5 cm square is dozens of times the geometry), or a live light solution, which an integrated chip cannot carry.

### 3. Material truth

| Where | Stone | What it shows |
|---|---|---|
| Court, tower, Ambulatory | warm sandstone, beds running level through every wall because it is one rock | vertical pick marks to 4 m, coarser above; dark run-off under each spout and ledge; pale where the falls keep it wet |
| Sanctum | basalt | lamp soot rising from the flame; oil polish on the altar edge |
| Hall | grey-brown sandstone, floor rubbed smooth on the route | soot above lamps, polish on pillar corners between 0.8 and 1.5 m, dust in the recesses |
| Nave | basalt as at Karla, ribs cut from the rock | flat chisel marks in different directions bay by bay |
| White Gallery | white marble in slabs with real joints 1 to 2 mm, veins that do not run across a joint | slight yellowing low down, no gilt lines |
| Workshop, Quarry | freshly cut face, wedge holes in rows | dust and chips on the floor |
| Descent | sandstone darkening toward the water | a tide line, green in joints below −9 m, wear in the middle of each step |
| Star Chamber, reliefs, Colossus | as now | dust on upward faces, edges worn |

**Gold leaf** only where a building would have it: the tower's finial, one thin band on the rotunda's crown, the pendant's tip. Broken and worn,
never an outline. **Joints** only in built work (paving, marble slabs); cut rock has none, and the brick pattern on it goes. **No repeats**: stone is laid from three sides at true size, as now, with a second scan mixed in by a slow
noise, and dirt, water and wear come from the baked occlusion and the height above the floor.

## What it costs

`npx tsx scripts/architecture/cost.mjs`. **Today's figures were counted; the proposal's are estimates** from areas and from what each carved part costs now. The first carved stage must replace them with counts.

### Triangles

| | Today | New plan, today's standard of carving |
|---|---:|---:|
| All rooms | 1,619,572 | about 1,804,000 |
| Corners | 1,324,408 | about 1,349,000 |
| World geometry, MB | 13.2 | about 13.4 |
| Most drawn at once | 1,619,572 (the Rim) | about 969,000 (the Rim) |

(With the land outside, today's whole is 1.77 million.) Drawn from each place, land left out:

| Standing in | Today | New plan | | Standing in | Today | New plan |
|---|---:|---:|---|---|---:|---:|
| Cleft | 750,384 | 600,000 | | Workshop | 569,720 | 543,000 |
| Court | 1,113,108 | 893,000 | | Bazaar | 569,720 | 637,000 |
| Sanctum | 514,994 | 525,000 | | Descent | 1,379,156 | 669,000 |
| Hall | 882,850 | 903,000 | | Reliefs | 657,762 | 602,000 |
| Nave | 583,240 | 642,000 | | Colossus | 565,854 | 467,000 |
| White Gallery | 583,240 | 618,000 | | Star Chamber | 476,802 | 307,000 |
| Ambulatory | – | 769,000 | | Upper Walk | – | 547,000 |

Which rooms are in sight from where was judged from the plan, room by room, and not computed; the first carved stage must measure it. Five places come out up to 12 % above their own figure of today, because the court is now seen from them through the ring. The court needs a lighter version for doors and windows; with it at half, all five are below. **Rule: with carving, no place may draw more than 1.1 million**, two thirds of today's worst.
That leaves the carving 200,000 to 600,000 triangles in each view: some twelve pillars at full detail, thirty at the middle one, and the bands near at hand. Carving kit on disk: about 420,000 triangles, 2 to 3 MB, and six sheets of heights and normals, about 15 MB, loaded with the rooms that use them.

### Light

| | |
|---|---|
| Surface | 167,000 m²: 65,000 at 5 cm, 26,000 at 10 cm, 76,000 at 25 cm |
| Texels, a quarter lost to packing | 37 million, 9 sheets of 2048 × 2048 |
| Graphics memory, both textures, compressed, with smaller copies | 100 MB for everything, 70 MB for the largest view |
| Files | at most 100 MB for all rooms, before packing, fetched room by room: 1 to 10 MB for most, some 23 MB each for the court and the well. The light at the corners (4 of 24 bytes) then goes |
| Download | Four promises, checked on every bake by `scripts/world/budget.mjs`: what the first rooms need stays within 3 % of the museum measured on 29 December 2026 (at most 124.8 MB on Low and Medium, 143.4 MB on High), and the doors wait five seconds for it at the most; whoever runs waits no longer than 6.7 seconds at doors on the shortest way to any room at 20 Mbit/s, and 3 at 50; no points fetched twice, and none of the finest by a small machine; a ceiling on a whole visit |
| Bake | about 23 times the points and twice the rays: some 5¼ hours on one 4-core [GitHub machine](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), too near the [limit of 6 hours a job](https://docs.github.com/en/actions/reference/limits), so it must be split. With one job for each room the slowest, the court, takes some 70 minutes, plus gathering |

The bake estimate scales today's 3½ minutes on 8 threads and assumes time grows evenly with rays. Bounces read one another's results between rooms, so jobs trace and save hits alone and one last job adds up the bounces; its memory (16 GB on those machines) must be tried first. The surface includes pillars, steps, arches and the tower: floors, walls and ceilings alone were multiplied by what the same sum misses in today's rooms (2.8 in the court, 2.7 in the well, 2.1 in the hall, 1.5 in the White Gallery). It is on the high side, because much of the tower is out of reach and needs less than 5 cm.

**Try 5 and 7 cm on one room first.** At 7 cm everything falls by about four tenths: 21 million texels, some 60 MB, 3 hours of machine time. Both are far finer than the light of today. If the two cannot be told apart at walking distance, take 7.

**Fluid on an integrated chip.** Fewer triangles in the worst view than today, two more texture reads per pixel, three fewer corner values. The texture reads are the risk: 16 texture units is all that WebGL 2 promises, and the stone shader must be counted against it. Measure on the integrated laptop chip before the first release, with `scripts/look/shoot.mjs`, and do not ship a stage that is slower than the one before.

### What assumes rectangles

| Where | Assumes | Change |
|---|---|---|
| `plan.ts` walking: `FLOORS`, `passages`, `rectIn`, `walkable` | axis-aligned rectangles, one floor per spot | outlines (polygon, ring, sector) with a door list, as in `design.mjs`; a **level** for the Upper Walk, bridge, tower balcony and ledge. The largest change |
| `groundY`, `zoneAt`, `zoneIn`, `poolAt` | height and room from x and z alone; the Rim as an exception | take the visitor's height; the Rim becomes one more level |
| `OPENINGS`, `SEES`, `engine.show()` | openings as upright boxes on the axes | boxes round turned doors still work, a little too large; new list; the ring split in four so that only the near quarter is drawn |
| `POOLS`, `water.ts` | square water, ripple box `uHalf`, moat ring 10.5, first two pools only | `inside` is already a function; pass the star as a distance function; ripples in the box round it |
| `reflect()`, `pools()` | level mirror, planes | unchanged: water and floors stay level. Only the outlines change |
| `sunMaps` | box x −122 to 120, z −185 to 136 | z to −205. Six per cent more ground on the same map: raise its size in that direction so that shadows do not get softer |
| `shafts()` | prisms at `NAVE.x0`, wells, slots | positions from the plan; wells turned to the ring |
| Reflection boxes (`CUBES`) | a room is an upright box | keep for the Nave and wings; a cylinder for hall, rotunda, Star Chamber; ring rooms use the nearest of several |
| `shaders.ts` `course()`, `wetness()` | world positions and 6 m repeats of the old rooms written in | read a room's centre and kind: straight courses, rings, or star. Must be done together with whoever holds that file |
| `geometry.mjs` `plane`, `tunnel`, `funnel`, terrain holes | rectangular holes along x or z | holes from outlines; doors take a frame, as arches, balconies, brackets and merlons already do |
| Land (`COUNTRY`) | meets the mountain at z −221 | new well reaches −199: move the join 25 m north |
| `panels.ts`, `atlas.ts` | the court's south wall, facing north | two faces still due north, so a new position is enough. The outline is not touched |
| `film.ts`, `content/film.ts`, moments, marks, `life.ts`, `cloth.ts`, `rain.ts` | places as numbers | new numbers from `plan.ts`; a film published from the studio must be routed again by hand |
| `Map.tsx`, `plan2d.ts`, `planNames.ts`, admin `SlotMap`, `FilmEditor` | the moat's path in full, rooms as rectangles, names set level | paths from the outlines; names along curves; a second drawing for the Upper Walk |
| `content/fit.ts` | ceilings and walls by room | from the outlines |
| `bake.mjs` | chunk list, screens and window as boxes | new chunks (`ring`, `upper`, `dawn`, `moon`, `quarry`, `lotus`), turned screens |
| `scatter.mjs`, `collide.mjs`, `roam.mjs`, `sun.mjs`, `check.mjs`, tests | today's ranges | follow the plan; the robot must also climb |
| Texts: home page, `/guide`, i18n in three languages, film | “thirteen places” | the new count, and a card with a real picture for each new place |

## Order of building

Each stage is a whole museum: every room, work, game and link is there on the day it goes live. A stage is ready when all of this is done **for the
whole museum**: full bake, `scatter`, `collide`, the robot, the map, film, moments and marks, tests, texts in three languages, new pictures, home-page
card, and frame times on the integrated chip no worse than before. It goes live in one deployment. If it fails, the one before it is put back.

| | What | Why it can stand alone | What one sees |
|---|---|---|---|
| **1. Light and stone** | light maps, worn edges, true stone, no gilt outlines, **on today's plan** | no room moves | the end of streaks, paper edges and wallpaper, everywhere at once. The answer to “cartoonish” |
| **2. Outlines and levels** | `plan.ts` learns polygons, turned doors and floors above one another; today's rooms are described in it | pictures before and after must be the same, pixel for pixel but for noise | nothing. The Rim is walked to by the same code as everything else |
| **3. The court** | star, moat, Ambulatory, Upper Walk and bridges; the crescent White Gallery, the Bazaar and Workshop turned to the tower; the Nave on its new line; map and slab on their walls. **Hall, Descent, reliefs, Colossus and Star Chamber are not reshaped, only slid**: the hall 10 m north, the others 16 m | the ring needs their old places, and they need only a straight move, which the present code can carve. The hall's south door opens on the ring | the greatest change of all |
| **4. The well** | star, cloister, nine cells, screen; curved reliefs, Dark Room, Colossus and evening gate; Star Chamber in its new place, all in one release | they all hang on the well's ring. The square hall still stands between, on the same line, with the same two doors | the second star |
| **5. The hall** | round hall and dome, two moon courts, and their doors to the rotunda, Dark Room, Colossus and Star Chamber | the crescents fit only between two finished rings | the crossing of the figure of eight; three more dead ends go |
| **6. The last doors** | the Quarry and the Lotus Court, the Nave's second door | nothing else moves | one can walk everywhere without turning back |
| **7. Carving** | what the rooms of 3 to 6 have not yet had: ceilings, door frames, brackets | rooms one at a time | depth wherever one goes near |

New rooms are carved to the new standard from stage 3 on. The plans of stages 3 to 6 were tested too: `npx tsx scripts/architecture/stages.mjs` finds
every room reached, 1.2 m of rock between any two, and no door through a third, in each. (It also showed that the hall cannot come before the well: the moon courts would cut into
the square one.) Rooms with one way in go from eight today to five, five, two and none.

## Questions for the owner

1. **The partners' slab** beside the map, or facing it across the entrance? *Recommended: across. The two north-facing walls are twins, and one reads each alone.*
2. **Do the new places count as places**, with a name on the map and a line? *Recommended: yes, eight of them. All present names stay.*
3. **The evening beam in the Nave** is painted at 7.2°, not the sun's 19.1°. Keep? *Recommended: yes. It is the room's identity.*
4. **194 steps to the Rim** on foot, or the present instant door? *Recommended: both.*
5. **Where is it baked?** *Recommended: on GitHub's machines, one job for each group of rooms, so that no laptop is needed.*
6. **A larger download**, room by room. The figure of 170 MB first named here was for a smaller plan; what counts now are the four promises of `scripts/world/budget.mjs`. *Recommended: accept, with a smaller set of light maps on the lightest setting.*
7. **A film already published from the studio** would fly through rock after stage 3. *Recommended: re-route the built-in film with each stage and set a published one aside, not delete it, until a curator has checked it.*
