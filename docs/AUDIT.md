<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/badge-check.svg" width="32" align="top" alt="">&nbsp; An honest audit, and what was done about it

> Kept as it was written. The building, its light, the languages and the way rooms are loaded have been replaced since: what holds today is in [MUSEUM.md](MUSEUM.md), and what is still
> missing in [CONTENT_STILL_NEEDED.md](CONTENT_STILL_NEEDED.md).

Written on 23 December 2026, looking at the live museum and at the two older ones. Each finding says what was wrong, and whether it is mended, partly mended or still open. The feature-by-feature comparison is in [FEATURES.md](FEATURES.md).

## What was wrong

| Finding | State |
|---|---|
| The visitor's own lamp did nothing in any room: a comment on one line had swallowed the code that places it | Mended |
| The Bazaar answered with an error on the live site after payments were added. The tests ran on SQLite, the site on Postgres | Mended. The Bazaar and payment tests now also run on a real Postgres before every release |
| Works under the cloister arches and round the stepwell had the weak light meant for works in open sun, so dark stone could not be read | Mended |
| The workshop's fifteen pieces stood only in the Bazaar | Mended. Each also stands in a gallery |
| The museum was beautiful and empty: nothing in it moved but water and dust | Mended in the court, the stepwell and the pool, with pigeons, flocks and fish. The rooms are still quiet |
| There was no reason to go and look in corners | Mended. Twelve masons' marks, with clues in the passport |
| Nothing showed precious metal in stone | Partly. Gold and gems set in jade are shown. No readable source for silver set in stone was found, so nothing is claimed about it |
| The home page did not match the other two museums, and used its display font everywhere | Mended |
| The credits said no sound was generated or recorded, which had stopped being true | Mended |
| A shop without a word about personal data | Partly. There is a page that says what is kept. Delivery, returns and tax are for the owner to decide |
| There was no way to have a fine moment again | The passport takes one back to five of them, each in its best light |
| In Firefox the museum stopped at 94% and never opened: the helper that keeps pages for offline use broke one request | Mended, and Firefox is now part of the checks |
| Loading showed a bar and nothing to read | Mended. Tips in three languages |

## What is still weak

1. **Labels are in English.** The interface speaks Hindi and Bengali; the texts about the works, the demonstrations and the guide do not. The Hindi and Bengali that exist have not been read by a native speaker.
2. **Some scans are soft.** A few source files hold no more detail than they show. The grain added close up belongs to the stone, not to the carving, and cannot replace a better scan.
3. **The workshop's pieces say little.** Stone, size, maker and place are unknown, so the labels leave them out. A buyer will ask.
4. **Prices are estimates.** They came from asking prices of comparable work and are marked "about". Nothing can be charged until somebody confirms a price.
5. **No real payment has been made.** The payment code was tested against stand-ins for Stripe, PayPal and Razorpay.
6. **Tested on few machines.** After each release the museum is opened and walked in the engines of Chrome, Safari and Firefox on a Mac in the cloud, the first two also at a phone's size. No real phone has been tried by hand.
7. **Placing a work in one's own room is new.** The button shows on phones that can do it. The file made for iPhones is checked; the version for Android has no check at all, and neither has been tried by hand.
8. **Smoothness is only measured on a hosted Mac.** The robots time a frame in five rooms, which shows when a change makes things slower. It says little about an older phone.
9. **The sound has been measured, not judged.** Every room is loud enough to hear and none clips. Whether the rooms sit well beside each other needs a person with headphones.
10. **Two small flaws in the picture.** The relief of Ravana shaking Kailasa has an orange backing from its scan, and at night the opening above the Cleft is darker than the sky should make it.
11. **Rain uses the light of a dry day.** It is dimmed and the stone is wetted, but the light in the rooms was not computed again for a grey sky.
12. **The newest works lack some extras.** The twelve sculptures of the Gallery of Reliefs and the Star Chamber are not yet in the Mason's Eye or in the globe game, and their texts are in English only.
13. **Two scans were closed by us.** The back of the teocalli and the muzzle of the bull sundial had holes, now filled with plain stone and recorded as our repair.

## What the other two museums have and this one does not

| Missing here | Why, and whether it is worth adding |
|---|---|
| Places to sit (both) | Small, and pleasant in the Descent and the Nave |
| A film on a theatre screen (both) | Not advised. The demonstrations stand in the room, which is better than a screen |
| Print studio, visitors' wall, potter's wheel | They belong to cloth and clay. Carving, mending and designing an inlay take their place |

## Strategies

**Realism.** The light is computed beforehand, so the cheapest gains are in surfaces and in life. Cloth now hangs in the Bazaar and lifts as people pass. Keep adding what moves by itself: leaves on the terrace, lamps that lean when somebody runs past. Give each stone its own shine; metal in the demonstrations already has it.

**Statues.** Replace the softest scans first, not the least famous. Ask the workshop for larger originals of its own fifteen pieces: they are the only works here for which better files can simply be requested.

**The game.** The marks give a reason to explore, and the Mason's Eye already sets five new works to find each day. The loading screen now says so.

**Selling.** In this order: confirm facts and prices, enter the payment keys, then send one test bill through each provider.

**What nobody else has.** A palace one can swim in, climb over and get lost behind the waterfall of, and in it the making of stone from quarry to gold inlay. New work should lean on that, and not on more pieces on more plinths.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
