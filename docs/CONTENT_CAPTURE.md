<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/camera.svg" width="32" align="top" alt="">&nbsp; Content capture guide: from a sculpture to the museum

A field guide for the workshop team and for whoever brings a scan in: how to scan a sculpture, how to photograph it,
how to write its label, and the two ways into the museum. The studio (`/admin`) suits one work. The scripts in `scripts/pieces`
make the museum's best quality, with three levels of detail and light worked out on the stone.

> Nothing in the museum should state a fact that nobody has supplied. Leave a field empty rather than guess: a label
> shows only what is filled in. What is outstanding is in [CONTENT_STILL_NEEDED.md](CONTENT_STILL_NEEDED.md).

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
  subgraph Field["In the workshop"]
    K["Scan<br/>80 to 150 photographs"]
    F["Photographs<br/>and measurements"]
    W["Facts for the label<br/>from the maker"]
  end
  subgraph Studio["Studio, in the browser"]
    OP["3D scan import<br/>simplify, WebP"]
    ED["Museum page<br/>stand, height, label"]
  end
  subgraph Scripts["Scripts, on a computer"]
    RE["reduce, finish, full<br/>three files, light baked"]
    CO["collection.ts<br/>and a release"]
  end
  VI["On its stand<br/>open, turn, light it"]
  K --> OP --> ED --> VI
  K --> RE --> CO --> VI
  W --> ED
  W --> CO
  F --> ED
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  classDef gold fill:#FAEECD,stroke:#CD9200,color:#1E1B2E
  class OP,ED,RE,CO accent
  class VI gold
```

| Material | Minimum | Where it goes | Visitors see |
|---|---|---|---|
| Scan of the sculpture | 80 to 150 photographs, GLB with its largest textures | the studio, or `scripts/pieces` | the work on its stand, and in the hand |
| True height | a ruler, in centimetres | the field `real` | the true size on the label |
| Studio photographs | plain ground, soft light | the Bazaar listing | the listing's pictures |
| Facts | only what the workshop vouches for | the label | the work's panel, `/guide`, `/credits` |

---

## 1. Scanning a sculpture

Use a camera or a phone with **Polycam**, **RealityScan** or another photogrammetry app in photo mode.

### Set-up

- Soft, even light: an overcast day in open shade, or two soft boxes. No hard sun and no flash. A shadow in the picture stays on the
  stone for good, and the museum has its own light.
- Put the piece on a turntable or walk round it. A ruler or a colour card stands beside it in the first pictures.
- **Polished stone shines**, and shine breaks a scan. Do not powder or spray a piece without its owner's consent. Use very large
  soft light, or polarising film on the lights and a polarising filter on the lens, turned until the shine is gone.
- **Pierced and deep-cut work** needs more pictures into every hollow. What the camera does not see becomes a hole or a lump.

### Capture

- Three rings of pictures: low, level and high, one about every 10 degrees. Then close pictures of the face, the hands,
  inscriptions and tool marks.
- Lock focus and exposure. Keep the piece at about two thirds of the frame. No blur.
- Turn it over for the base only if that is safe.

### Export

- Export **GLB**, at the highest detail and with the **largest textures** the app offers. The sharpness one sees close up comes from the pictures
  more than from the triangles.
- Do not simplify in the app. Keep the original pictures and the first export.
- Measure the true height, width and depth.

---

## 2. Scans from other collections

| Licence on the source page | Use |
|---|---|
| CC0 | yes, and credit it all the same |
| CC BY 4.0 | yes, with author, licence and link |
| Non-commercial, no-derivatives, or none stated | no |
| Study use only, in the page's text | no, unless the holder's permission is in writing |

Read the page's text and not only the licence button: three Egyptian works here say CC BY and ask for study use only, and are shown by
permission. Leave out ivory, tusk, bone, horn, antler and coral; the rules refuse them. Do not take a cast for an original. A museum's scan is
never offered in the Bazaar.

---

## 3. Writing the label

| Field | Guidance |
|---|---|
| **Title** | the name the workshop or the holding museum uses; else what can be seen |
| **Place, date, material** | short facts somebody vouches for; empty when unknown, never estimated |
| **Text** | one to three short sentences: what to look at. For a workshop piece, only what can be seen |
| **Credit, licence, source** | who scanned it, under what licence, and the link; the workshop's own pieces carry the licence *Workshop* |
| **Real height** | measured; empty when unknown |
| **Confirmed** | on only when the workshop has said so |

Name a maker only with the maker's consent, as they write it. Labels are written in English; the other languages stand in `src/stone/i18n/words/<language>.json`, Hindi and Bengali partly in `works.hi.ts` and `works.bn.ts`. The studio has no field for them; words for one language can be set in Sutradhar.

---

## 4. Through the studio

For one work, without a release of the code. Everything runs in the browser, so use a computer with Chrome or Edge.

1. **/admin → Museum.** Make a piece, choose an empty stand and write the label. It stays a draft.
2. **/admin → Capture tools → 3D scan import.** Choose the `.glb`, or the `.gltf` with its files. Set the triangle budget (150k
   for a carving that will be seen close), the largest texture (4096 px) and the real height in centimetres. Compare before and after, then upload and assign it to the
   **Object** of the same name.
3. **Back in Museum**, check it in the preview beside the form, set the height it is shown at and which way it faces, and save. The server
   measures the file itself.
4. **Publish.** The page lists what stands in the way: a piece too wide for its place, a missing licence or credit, a file over
   60 MB. A file over 20 MB is a warning.

A work brought in this way has one file, used at every distance, and no light worked out on its surface. For a work that stays, use
the scripts.

*Capture tools* also tiles large flat photographs for deep zoom. Visitors have no viewer for them here: every work is a sculpture in the round.

---

## 5. Through the scripts

For works that ship with the museum. Keep raw downloads **outside the repository**.

| Step | Command | What it does |
|---|---|---|
| Find | `node scripts/pieces/fetch/search.mjs <out.json> <queries.txt>` | searches Sketchfab for downloadable CC0 and CC BY scans |
| Download | `node scripts/pieces/fetch/download.mjs <env file> <detail.json> <folder> <key> …` | fetches the original (the `gltf` archive; the `glb` in the same answer is a cut-down copy with 1024 px pictures); refuses any other licence. The env file holds `SKETCHFAB_API_TOKEN` |
| Enter | `src/stone/world/collection-4.ts` | id, title, stand, height, credit, licence, source |
| Record | `node scripts/pieces/sources.mjs --only <id>` | reads the source page again and writes `src/stone/world/sources.json`: address, author, licence, the licence's own words and the day they were read |
| Reduce, only for the look step | `node scripts/pieces/reduce.mjs <rawDir> <cacheDir>` | one clean mesh for each texture, 48,000 triangles |
| Look | `node scripts/pieces/views.mjs <folder> <out.jpg> <id>` | front, side and top; then the turn goes into `orient.json` |
| Trim | `scripts/pieces/trim.json` | cuts away a scale board, ground, a loose rod, or scraps that float free of the work; `rods` puts plain dark rods under a work whose legs are lost, and its label says that they are ours |
| Build | `node scripts/pieces/build.mjs <rawDir> --only <id>` | writes far, near and full from the original, with shade and light worked out on the stone; `--team <dir>` for the workshop's own files |
| Specks | `node scripts/pieces/patches.mjs --only <id>` | measures how much of the surface lies on patches under 3 pixels, which show as specks close by. The build stops by itself when full or near has more than a tenth |
| List | `node scripts/pieces/index-full.mjs` | says which works have a whole scan |
| Measure | `node src/stone/content/measure.mjs` | true sizes into `dims.json`, for the fit checks |
| Check | `node scripts/pieces/winding.mjs <id>`, `npm test` | does it face outward, does it fit, is it credited |

`download.mjs` reads the licences that `scripts/pieces/fetch/detail.mjs` writes down. It is run as `node scripts/pieces/fetch/detail.mjs <folder> <key> …` and
looks in that folder for `col/found.json`, the list that `search.mjs` wrote. The workshop's own files are named in `scripts/pieces/team.json`; world scans by the first six characters of their Sketchfab id. A piece that needs a new
stand also needs `node scripts/world/bake.mjs --probes`, which traces the light at that stand.

| File in `public/pieces` | Holds |
|---|---|
| `<id>.far.glb` | about 10,000 triangles, a 512 px photograph |
| `<id>.glb` | up to 120,000 triangles, a 2048 px photograph, and a 1024 px normal map drawn from the full mesh |
| `<id>.full.glb` | every triangle of the scan except what `trim.json` cuts away; the photograph up to 4096 px and the scanner's own normal map up to 2048 px |

No picture is ever larger than its source. In every normal map green points down the picture (+v), as the museum's shader reads it; three's own materials need `normalScale.y *= -1`.

After the release, works that are new in the build appear in the studio as an offer to add them; nothing a curator changed or removed is touched.

### Works looked at and left out

Kept here so that nobody takes them in by mistake. Looked at in December 2026.

| Work | Why it is not shown |
|---|---|
| Tamil inscription, Aceh (Maritime Asia Heritage Survey) | the licence field says CC BY, the text of the same page names a non-commercial licence without changes. The Survey can be asked |
| Head of Buddha from Mathura, Cleveland 1963.504 | the licence field says CC0, the text of the same page says CC BY-NC-SA |
| Seated Buddha Preaching; Manjushri (British Museum) | their place, date and material were not found in the museum's own record |
| Elephant from the Western Deccan (Victoria and Albert Museum) | its scanner calls the scan poor and badly lit; a carving from Bihar stands in its place |
| Yoga Narasimha, Hampi | the back and the top look made by hand, not scanned |
| Figure from Belur | made from a video, too coarse to stand near |
| Surya from Kashmir; Kali from Kerala | brass; wood |

### Checklist before publishing

- [ ] It faces the visitor and stands without floating or sinking
- [ ] Nothing of the scanner's table, board or ground is left
- [ ] Colour checked against the real piece
- [ ] True height entered, or left empty
- [ ] Credit, licence and link are right
- [ ] The text has been read by the workshop, or says only what can be seen
- [ ] Looked at with the lamp, by day and at night

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
