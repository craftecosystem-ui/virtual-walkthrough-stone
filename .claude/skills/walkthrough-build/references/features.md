# Every feature in the three museums

One row a feature: what it does, who has it, which version to copy, and how to do better.

**C** is `cloth:` (hand block printing), **Y** is `clay:`, **S** is `stone:`. A small mark such as (Y) means partly or switched off.
`stone:src/museum/` holds only shared parts. For the whole older code look in `clay:`.
"Copy" from clay or cloth means: port the behaviour. Their files lean on React Three Fiber, their store and their plan, which stone does not have.
Plan and map *design* belong to the skill **walkthrough-architecture**.

## Before the doors

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Landing page | Hero film, rooms, features, how to visit | C Y S | `stone:app/page.tsx` | A hero filmed from the finished museum, under 2 MB, with a still for slow lines |
| Room cards | One card and one real picture for every room | C Y S | `stone:app/page.tsx`, list `ROOMS` | A test that fails when a room has no card |
| Feature cards | One card and one real picture for every feature | C Y S | `stone:app/page.tsx`, list `FEATURES` | Short moving pictures |
| Automatic pictures | A script walks the museum and takes the pictures | C Y S | `stone:docs/tools/capture-landing.mjs`, `clay:scripts/capture-landing.mjs` | Run it at every release |
| Hero picture | A still first, wide or tall; a short silent film over it on wide screens, not with reduced motion or saved data | film C Y S, tall still S | `stone:app/landing/HeroMedia.tsx` | Follow the hour: evening and night stills exist but the hero shows only day |
| List of exhibitions | Several exhibitions in one site | C Y | `clay:app/landing/ExhibitionList.tsx` | |
| Loading screen | Real progress by weight, tips in three languages | C Y S | `stone:src/stone/ui/Threshold.tsx` | Something to look at while waiting: the first work, turning |
| Shaders built first | No freeze after Enter | C Y S | `clay:src/museum/effects/Precompile.tsx` | Under 20 seconds on a weak laptop |
| Entry choices | Enter, take the tour, language, trail | C Y S | `clay:src/museum/ui/EntryScreen.tsx` | |
| Arrival | A short flight to the door; any key skips it | C Y S | `clay:src/museum/navigation/ArrivalFlight.tsx`, `stone:src/stone/engine/film.ts` | |
| No 3D on this device | A kind page with a way to the guide | C Y S | `clay:src/museum/ui/WebGLUnsupported.tsx` | |

## On the screen

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Toolbar | Few buttons, one style in all museums | C Y S | `stone:src/stone/ui/Hud.tsx` | |
| Room name | Shown on entering a room | C Y S | `stone:src/stone/ui/Hud.tsx` | |
| Menus | Close on `Esc` or a press outside, and give focus back | C Y S | `stone:src/stone/ui/Menus.tsx` | |
| Side panel | Lists every feature. A new one is one line in `ENTRIES` | S | `stone:src/stone/ui/Panel.tsx` | |
| Small map | Whole plan or round compass, position and heading, click to go | C Y S, round S | `stone:src/stone/ui/Map.tsx` | See the sister skill |
| Full plan | All rooms and works, by search and list | C Y S | `stone:src/stone/ui/Map.tsx`, `clay:src/museum/ui/Minimap.tsx` | See the sister skill |
| Languages | English, Hindi, Bengali | C Y S | Words: `stone:src/stone/i18n/index.ts`. Content: `clay:src/museum/i18n/content.ts` | Stone's labels are English only. Translate the content as clay does, checked by a native reader |
| Quality menu | Auto, Low, Medium, High, Ultra | C Y S | `stone:src/stone/ui/Menus.tsx`, `stone:src/stone/ui/prefs.ts` | Change setting without a pause |
| Help | Keys, touch, moments, settings | C Y S | `clay:src/museum/ui/HelpOverlay.tsx`, `stone:src/stone/ui/Help.tsx` | |
| First hint | Five controls, once | C Y S | `stone:src/stone/ui/Hud.tsx` | See `interaction.md` |
| Controls | Drag, click the floor, click a work | C Y S | `interaction.md` | |

## Tour and film

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Guided tour | Walks the visitor from stop to stop; pause, back, next, spoken | C Y | `clay:src/museum/tour/engine.ts`, `clay:src/museum/tour/TourOverlay.tsx` | **Stone has only a film.** Have both. Add short tours: 5 minutes, children, makers |
| Tour finds its way | Walks by doors, not through walls | C Y | `clay:src/museum/tour/pathing.ts` | Use `feel:src/stone/world/way.ts` |
| Film | A camera ride with captions; 67 stops, 382 seconds | S | `stone:src/stone/engine/film.ts`, `stone:src/stone/content/film.ts` | Chapters one can choose |
| Spoken captions | Voice reads captions or stops | C Y S | `stone:src/stone/sound/narration.ts` | A recorded human voice in each language |
| Moments | Set scenes one can play again: rain, bells, birds | Y 13, S 5 | `clay:src/museum/spectacle/momentList.ts`, `stone:src/stone/world/moments.ts` | |
| Perches and rides | Balcony, roof and well one cannot reach on foot | Y | `clay:src/museum/navigation/perch.ts` | |

## Works

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Label panel | Title, place, date, material, text, credit, licence, source | C Y S | `stone:src/stone/ui/Inspect.tsx`, `clay:src/museum/ui/InfoPanel.tsx` | Same facts in three languages |
| Turn in the hand | The whole scan, turned and enlarged in the light of its room | C Y S | `stone:src/stone/ui/Inspect.tsx` | Larger pictures: see `rendering.md` |
| Lamp | The visitor's own light, moved round the work | S | `stone:src/stone/ui/Inspect.tsx` | For metal, let the lamp be a soft bar as well as a point |
| Deep zoom | A very large photograph with a centimetre scale bar | C Y | `clay:src/museum/ui/deepzoom/DeepZoomViewer.tsx`, `clay:scripts/generate-deepzoom.mjs` | **Stone has no viewer.** Link points on the scan to deep photographs |
| Inside the clay | Cuts a pot open to show how it was built | Y | `clay:src/museum/ui/insideClay.tsx` | For metal: a cut through a lost-wax mould |
| True size | Says how big the real one is | S | `scaleNote` in `stone:src/stone/ui/content.ts` | A hand or a person beside it |
| Next and previous | Walk through a room's works | S | `stone:src/stone/ui/Inspect.tsx` | |
| Keep works | A heart, kept on the account | C Y S | `stone:src/stone/ui/desk.ts`, `clay:src/museum/ui/Social.tsx` | |
| Share card | A picture of the work with its facts | S | `stone:src/stone/ui/Card.tsx` | |
| Makers | A page and card for each maker | C Y S | `clay:src/museum/ui/MakerCard.tsx`, `clay:app/makers/[id]/page.tsx` | Film of the maker at work, with consent |
| Comments, guest book | Notes on works and on the visit; staff approve | C Y S | `stone:src/stone/ui/GuestBook.tsx`, `clay:src/museum/ui/Comments.tsx` | |

## To do

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Making stations | Six animated demonstrations: quarry, figure, screen, lathe, inlay, gold | S | `stone:src/stone/making/index.ts`, `stone:src/stone/ui/StationPanel.tsx` | Let the visitor do each step |
| Games | Carve, find, mend, inlay, place on a map | S | `stone:src/stone/games/kit.ts` and its folders | One game from each stage of the craft |
| Print studio | Design and print a cloth | C | `cloth:src/museum/studio/PrintStudio.tsx`, `cloth:src/museum/studio/printEngine.ts` | |
| Potter's wheel | Throw a pot | (Y) off, `GRAND_FLAGS.clayStudio` | `clay:src/museum/studio/potEngine.ts` | |
| Visitors' wall | Approved visitor works hang in the museum | C | `cloth:src/museum/studio/printsApi.ts`, `cloth:src/admin/pages/PrintsPage.tsx` | **Stone lacks it.** Keep each work private until approved |
| Passport and seals | Stamps for rooms and deeds; 25 in stone, 16 in clay | Y S | `stone:src/stone/ui/PassportSheet.tsx`, `stone:src/stone/ui/seals.ts`, `clay:src/museum/trail/passport.ts` | |
| Trail for families | Find the motifs | C Y | `cloth:src/museum/trail/trail.ts`, `cloth:src/museum/trail/TrailUI.tsx` | |
| Masons' marks | Twelve small marks to find with the lamp | S | `stone:src/stone/world/marks.ts` | |
| Photo mode | Clean view, saved picture with caption | C Y S | `stone:src/stone/ui/Photo.tsx` | |
| Framed views | A list of best places to take a picture, each with its light | Y | `clay:src/museum/ui/PhotoMode.tsx` | **Stone lacks it** |
| Ray-traced photograph | Light traced from where one stands | C Y S | `stone:src/stone/engine/photo.ts`, `clay:src/museum/effects/PathTracer.tsx` | |

## Place and air

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Sound of the place | Room tone, steps by floor, water, birds, crafts | C Y S | `stone:src/stone/sound/index.ts`, `clay:src/museum/media/soundscape.ts` | Real recordings of the workshop |
| Echo of each room | Each room sounds its size | Y S | `stone:src/stone/sound/rooms.ts` | |
| Music that follows the tour | Quiet and generated | Y | `clay:src/museum/spectacle/music.ts` | |
| Sound captions | Names each sound for deaf visitors | Y | `clay:src/museum/spectacle/captions.ts` | **Stone captions only its film** |
| Hours | Three in stone, five in clay, with a dial | C Y S | `stone:src/stone/ui/daylight.ts`, `clay:src/museum/ui/DayDial.tsx` | |
| Real sun | Sun for the place and the visitor's clock | Y S | `stone:src/stone/sky/sun.ts`, `clay:src/museum/lighting/solar.ts` | |
| Rain | Falls, wets the floor, changes the light | Y S | `stone:src/stone/engine/rain.ts`, `clay:src/museum/lighting/weather/Monsoon.tsx` | Wet light on reliefs too: stone's stay dry |
| Oil lamps at night | Rows of small flames | Y | `clay:src/museum/config/diyas.ts` | |
| Water | Mirror, ripples, falls | Y S | `stone:src/stone/engine/water.ts`, `clay:src/museum/materials/waterShader.ts` | |
| Body: jump, climb, swim, dive | Weight and touch, never stuck | S | `stone:src/stone/world/body.ts`, `stone:src/stone/world/collide.ts` | Only if the place asks for it |
| Living things | Birds, dust, cloth in the wind | S, cloth C | `stone:src/stone/engine/life.ts`, `stone:src/stone/engine/cloth.ts` | |
| Theatre | Screen with sound from its place | C Y | `clay:src/museum/media/VideoScreen.tsx` | **Stone lacks it.** Real films of makers |
| Seats and signs | Benches and signs on the way | C Y | `clay:src/museum/furniture/Bench.tsx`, `clay:src/museum/amenities/Amenities.tsx` | |
| Wall map of India | Where the craft lives, official outline | C Y S | `stone:src/stone/engine/panels.ts`, `clay:src/museum/models/mapWall.tsx` | See `content.md` |

## Together

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Presence | Others are seen: figures with names (C Y), lights without names (S) | C Y S | `clay:src/museum/live/PresenceLayer.tsx`, `stone:src/stone/live-visitors/lights.ts` | |
| Live tours | A signed guide leads, points, mutes, chats | C Y S | `stone:src/stone/live-visitors/session.ts`, `clay:src/museum/live/session.ts` | Voice |
| Moments in a tour | The guide plays rain or lamps for all | Y | `DOCENT_MOMENTS` in `clay:src/museum/spectacle/momentList.ts` | |
| VR | Walk in a headset | C Y S | `stone:src/stone/xr/rig.ts`, `clay:src/museum/xr/VRRig.tsx` | Try a real headset. Nobody has worn stone's |
| AR | A work on one's own table | C Y S | `stone:src/stone/xr/ar.ts`, `stone:src/stone/ui/InRoom.tsx`, `clay:src/museum/xr/ARView.tsx` | Try it on two real phones |

## Shop

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Shop room | Workshop pieces on shelves | C Y S | `clay:src/museum/config/satellites.ts`, `stone:src/stone/market/Panel.tsx` | |
| Bazaar pages | Listing, basket, enquiry, commission | S | `stone:app/bazaar/page.tsx`, `stone:src/stone/market/store.ts` | |
| Payments | Sums from the server; off until keys are set | S | `stone:src/server/payments.ts`, `stone:docs/PAYMENTS.md` | One real payment and refund before opening |

## Behind the scenes

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Studio (admin) | Works, texts, media, makers, exhibitions, people, history | C Y S | `stone:src/admin/AdminApp.tsx`; stone's own pages in `stone:src/admin/pages/stone/StonePage.tsx` | |
| Publishing rules | Draft, check, publish, roll back | C Y S | `stone:src/stone/content/check.ts` | |
| Live preview | See an edit in 3D before publishing | S | `stone:src/admin/pages/stone/Preview.tsx` | |
| Tools inside the museum | Staff move works and set tour stops where they stand | C Y | `clay:src/museum/staff/StaffMode.tsx` | **Stone lacks it** |
| Checklist | What each item still needs | C Y S | `stone:src/admin/pages/ChecklistPage.tsx` | |
| Analytics | Visits, rooms, works. No cookies, no names | C Y S | `clay:src/museum/analytics/tracker.ts`, `stone:src/stone/visits.ts` | |
| Heat map and tour funnel | Where people stand and where they leave the tour | C Y | `clay:src/museum/analytics/curatorTracking.ts` | Stone keeps the studio page but sends no positions |
| Errors | Faults of visitors' browsers reach the studio | C Y S | `stone:src/museum/utils/errorReporter.ts` | |

## Pages and access

| Feature | What it does | Who | Copy | How to surpass |
|---|---|---|---|---|
| Guide | The museum as a page to read and print, without 3D | C Y S | `stone:app/guide/page.tsx` | |
| QR labels | Printed code opens a work or room | C Y S | `stone:app/qr/[kind]/[id]/page.tsx`, `stone:src/museum/share/qr.ts` | |
| Credits | Every scan, texture and sound, with licence | C Y S | `stone:app/credits/page.tsx` | |
| Privacy page | What is kept and for how long | S | `stone:app/privacy/page.tsx` | |
| Deep links | Open a work, room, station or exact view | C Y S | `readLink` in `stone:src/stone/ui/session.ts`, `clay:src/museum/share/deepLink.ts` | |
| Reduced motion, contrast, large text | Follows the device, with switches | C Y S | `clay:src/museum/a11y/A11ySettings.tsx`, `stone:src/stone/ui/prefs.ts` | |
| Screen reader | Announces rooms and near works; skip link to the guide | C Y S | `clay:src/museum/a11y/A11yLayer.tsx` | Test with a person who uses one |
| Focus kept in panels | Tab stays inside | C Y S | `clay:src/museum/a11y/focus.ts`; stone uses the browser's own `dialog`: `stone:src/stone/ui/Frame.tsx` | |
| Offline copy | A service worker keeps files | C Y S | `stone:public/sw.js` | Test in Firefox. It once hung there |
| Test hook | Scripts drive the museum | C Y S | `stone:src/stone/engine/hook.ts` | |
