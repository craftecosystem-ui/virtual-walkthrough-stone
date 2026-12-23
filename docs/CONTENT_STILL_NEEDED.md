<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/archive.svg" width="32" align="top" alt="">&nbsp; What the museum still needs

What the workshop and the owner are still to send, decide or try. Until then the museum either says that a fact is not confirmed or stays
silent about it: no stone, maker, size or price has been invented and passed off as true.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
stateDiagram-v2
  [*] --> Unconfirmed: the piece as scanned
  Unconfirmed: Label says it is not confirmed
  Unconfirmed --> Confirmed: the workshop answers
  Confirmed: Stone, size and maker shown
  Confirmed --> Offered: firm price and availability
  Offered: Can be bought once a payment key is set
  Unconfirmed --> Held: in doubt
  Held: Out of the museum
  Held --> Confirmed: an admin lifts the hold
  Offered --> [*]
```

## The workshop's fifteen pieces

| What | For which | What is shown meanwhile |
|---|---|---|
| The stone of each piece | twelve; the elephant, the owl and the peacock are confirmed only as "stone" | the note that the workshop has not confirmed it |
| True height, width and weight | all fifteen | the height it is shown at, not a true size |
| Maker, place and year, with the maker's consent | all fifteen | nothing |
| **Larger originals of the scans** | all fifteen: the files in use are named "5mb", so larger ones probably exist | the scans as they are. These are the only works here for which better files can simply be asked for |
| Titles and texts read by the workshop | all fifteen | texts that say only what can be seen |
| Maker profiles | the makers who agree | none; `/makers/<id>` opens once one is written |

In the studio: **/admin → Museum**, open the piece, fill in the fields, switch on *confirmed*, publish.

## The Bazaar

| What | Who decides | What is shown meanwhile |
|---|---|---|
| A real price for each piece | the workshop | "About ₹…", the museum's estimate, which nobody can pay |
| Can it be bought, or made to order, and in what time | the workshop | "Ask the workshop" |
| Photographs of each piece for its listing | the workshop | a view of the scan |
| Tax, delivery, returns and refunds, in writing | the owner | nothing. Payment companies ask for these before they give live keys |
| Keys for Razorpay, Stripe or PayPal | the owner | enquiries only; no way to pay is offered |
| One test bill, and one refund, with each company | the owner, with test keys | the code has only met stand-ins |

How to switch payment on is in [PAYMENTS.md](PAYMENTS.md).

## Words and languages

| What | Where | What is shown meanwhile |
|---|---|---|
| A native reader for Hindi | `src/stone/i18n/hi.ts` | a draft made by a machine |
| A native reader for Bengali | `src/stone/i18n/bn.ts` | a draft made by a machine |
| Demonstrations, games and the Bazaar in Hindi and Bengali | no place for them yet in the code | English |
| A native reader for the Hindi and the Bengali, the labels of the works first | `src/stone/i18n/works.hi.ts`, `works.bn.ts`, `hi.ts`, `bn.ts` | machine drafts |

## Services and settings

| What | Why | Until then |
|---|---|---|
| The museum's address among the Google client's *Authorised JavaScript origins* | Google refuses the sign-in button from an address it does not know. This cannot be checked from the code | staff may not be able to sign in with Google here |
| The live service's address and key, and `LIVE_TOKEN_SECRET` | other visitors and led tours | both are hidden where they are missing |
| The museum's address in the bucket's CORS rules | the studio uploads straight from the browser to the bucket | large uploads may be refused |

`node scripts/deploy/settings.mjs --check` lists the settings that are missing.

## Things nobody has tried yet

| What | What has been done instead |
|---|---|
| A real phone, in the hand: heat, memory, thumbs | phone-sized windows in the engines of Chrome and Safari |
| An ordinary laptop: how smooth it is, how long the first visit takes | timed only on hosted machines |
| A headset on somebody's head | Meta's emulator |
| A work placed in one's own room, on Android and iPhone | the iPhone file is checked by a script |
| The sound, with headphones | loudness measured by a robot |
| Several real visitors and a led tour at once | tabs of one browser, and a stand-in for the service |

## Smaller gaps in the building

- Some of the world's scans hold no more detail than they show. Replace the softest first; see [AUDIT.md](AUDIT.md).
- The twelve newest works are not in *The Mason's Eye* or *Where in the World*.
- Rain uses the stored light of a dry day.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
