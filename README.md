<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/hero-dark.svg">
  <img src="docs/readme-kit/assets/hero-light.svg" width="100%" alt="The Carved Mountain: walk through a palace cut out of one mountain, in the browser, among 186 scanned works of stone">
</picture>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=600&size=20&duration=2800&pause=900&color=C090F5&center=true&vCenter=true&width=760&lines=Walk+through+a+palace+cut+from+one+rock;Turn+a+work+in+the+light+of+its+own+room;Swim+in+the+moat%2C+climb+to+the+rim;Watch+a+block+become+a+figure">
    <img src="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=600&size=20&duration=2800&pause=900&color=762CB1&center=true&vCenter=true&width=760&lines=Walk+through+a+palace+cut+from+one+rock;Turn+a+work+in+the+light+of+its+own+room;Swim+in+the+moat%2C+climb+to+the+rim;Watch+a+block+become+a+figure" alt="Walk through a palace cut from one rock. Turn a work in the light of its own room. Swim in the moat, climb to the rim. Watch a block become a figure.">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Web-Next.js_16-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="Web: Next.js 16">
  <img src="https://img.shields.io/badge/3D-Three.js_r188-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="3D: Three.js r188">
  <img src="https://img.shields.io/badge/Data-Postgres_17_+_S3-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="Data: Postgres 17 and S3">
  <img src="https://img.shields.io/badge/Host-Vercel_bom1-1E1B2E?style=for-the-badge&labelColor=762CB1" alt="Host: Vercel, Mumbai">
  <a href="https://carved-mountain.vercel.app"><img src="https://img.shields.io/badge/Visit-carved--mountain-1E1B2E?style=for-the-badge&labelColor=CD9200" alt="Visit the museum"></a>
  <a href="https://github.com/craftecosystem-ui/virtual-walkthrough-stone/actions/workflows/deploy.yml"><img src="https://github.com/craftecosystem-ui/virtual-walkthrough-stone/actions/workflows/deploy.yml/badge.svg?branch=main" alt="deploy workflow status"></a>
</p>

A museum of stone that you walk through in the browser, with no install and no plug-in: a palace cut out of one
mountain, with a tower standing in its court, a hall of sixty-four pillars, a white marble gallery
and a stepwell under a waterfall. It shows 186 scanned works, the workshop's own fifteen and 171 from India and
the world, and any of them can be opened and turned in the light of its own room. Visitors can also watch six ways of
working stone, play five games, swim, see the night under a large moon or a monsoon storm, and ask the workshop
about a piece in the Bazaar. The museum shares its database, its accounts and Sutradhar, the curators' common office,
with the hand block printing museum and the clay pavilion.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/stats-dark.svg">
  <img src="docs/readme-kit/assets/stats-light.svg" width="100%" alt="At a glance: twenty-one places, sixty-four pillars, a tower 34.7 metres high to its gilded tip, twenty-three languages">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/sparkles.svg" width="32" align="top" alt="">&nbsp; What it does

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/cards-dark.svg">
  <img src="docs/readme-kit/assets/cards-light.svg" width="100%" alt="What the museum does: walk, works, light, workshop, bazaar and curation">
</picture>

| Feature | For | Where it lives | Read more |
|---|---|---|---|
| Walk by click, keys, touch or gamepad; run, climb, swim, dive | visitors | `src/stone/engine/visitor.ts`, `src/stone/world/body.ts` | [Museum guide](docs/MUSEUM.md#controls-and-url-parameters) |
| 186 works to open, turn and light with a lamp | visitors | `src/stone/world/collection.ts`, `src/stone/ui/Inspect.tsx` | [The works](docs/MUSEUM.md#the-works) |
| The sun of the visitor's own clock and place, a large moon, rain and storm, a lamp to carry | visitors | `src/stone/sky`, `src/stone/engine/rain.ts`, `src/stone/engine/moon.ts` | [Light and graphics](docs/MUSEUM.md#light-and-graphics) |
| A path-traced photograph of the view | visitors | `src/stone/engine/photo.ts` | [Design](docs/DESIGN.md#light) |
| Six demonstrations, five games, masons' marks, passport | visitors | `src/stone/making`, `src/stone/games`, `src/stone/ui/passport.ts` | [Things to do](docs/MUSEUM.md#demonstrations-games-and-the-passport) |
| The Bazaar: listings, basket, enquiry, commission | visitors, workshop | `src/stone/market`, `app/bazaar` | [The Bazaar](docs/MUSEUM.md#the-bazaar), [Payments](docs/PAYMENTS.md) |
| English and the twenty-two languages of the Eighth Schedule | visitors | `src/stone/i18n` | [Languages](docs/VISITING.md#languages) |
| Other visitors, led tours, VR and AR | visitors, staff | `src/stone/live-visitors`, `src/stone/xr` | [Live and XR](docs/MUSEUM.md#other-visitors-led-tours-vr-and-ar) |
| Works, labels, film and opening hour as releases | curators | `src/stone/content`, `src/server/stone.ts` | [Backend](docs/BACKEND.md#the-museums-content-drafts-and-releases) |
| Sutradhar, one office for every museum: light, sky, rooms, walks and words | curators | `src/stone/sutradhar`, `src/server/sutradhar.ts` | [Sutradhar](docs/BACKEND.md#sutradhar-the-common-office) |
| 3D scan import and deep zoom tiling | curators | `src/admin/pipeline` | [Capture guide](docs/CONTENT_CAPTURE.md) |
| Heat maps, film funnel, errors, CSV | admins | `src/server/handlers/curatorAnalytics.ts` | [Analytics](docs/API.md#analytics) |
| Printable guide, QR labels, maker pages, credits | visitors | `app/guide`, `app/qr`, `app/makers`, `app/credits` | [Museum guide](docs/MUSEUM.md#pages-outside-the-3d-view) |

## <img src="docs/readme-kit/assets/icons/workflow.svg" width="32" align="top" alt="">&nbsp; How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/pipeline-dark.svg">
  <img src="docs/readme-kit/assets/pipeline-light.svg" width="100%" alt="How a sculpture reaches a visitor: scan, prepare, place, publish, visit">
</picture>

One Next.js 16 app serves the landing page, the museum, the curators' studio and the API. The museum is drawn by a
renderer written for it on plain Three.js r188 and WebGL 2 (`src/stone/engine`). One plan, `src/stone/world/plan.ts`, says where
every wall, stair, lamp and stand is; the carver, the light, walking, the map and the studio all read it. What is on
show comes from `/api/stone/content`, and from the collection built into the app when no server answers. `src/site.ts`
makes this build the stone museum, and every per-site row it reads or writes carries `site = 'stone'`.

<p align="center">
  <a href="docs/architecture/plan-live.png"><img src="docs/architecture/plan-live.png" width="820" alt="Floor plan of the museum as it stands, north at the top: the Cleft, the court with the tower, the Hall of Pillars and the Descent on one line, the other rooms around them, the Upper Walk and the Rim beside"></a>
</p>

The floor plan, drawn from that same file: twenty-one places, 201 stands for 186 works, and 114 straight flights in the Descent.
The red lines A to G show where the side views are cut.

<p align="center">
  <a href="docs/architecture/section-long-live.png"><img src="docs/architecture/section-long-live.png" width="900" alt="Long section A–A of the museum as it stands, looking west: the Cleft goes down to the court, where the tower stands 34.7 metres to its gilded tip; then the Hall of Pillars under its dome, the Descent with its water 14.2 metres below the floor, and the great fall behind it"></a>
</p>

Side view A–A, cut from south to north along the middle of the museum. The tower stands 34.7 m from the floor to the tip of its gilded finial.

<p align="center">
  <a href="docs/architecture/section-cross-live.png"><img src="docs/architecture/section-cross-live.png" width="900" alt="Two cross sections of the museum as it stands, looking north. B–B: the White Gallery, the court with the tower and the Sanctum in it, and the Nave. C–C: the Nine Cells, the Descent under the great fall, the Gallery of Reliefs and the Court of the Colossus"></a>
</p>

Side views B–B and C–C, cut from west to east through the court and through the Descent.

All three show the museum as it is built. Choose one to see it large. Every other drawing, with two more sheets of side views, the
small rooms enlarged, the visitor's map and the design of 23 December 2026, is in [docs/DRAWINGS.md](docs/DRAWINGS.md).

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
  subgraph Visitors
    B["Browser<br/>3D museum"]
    H["Headset<br/>WebXR"]
    C["Curator<br/>/admin"]
  end
  subgraph Vercel["Vercel bom1"]
    N["Next.js 16<br/>pages and Route Handlers"]
  end
  PG[("Supabase<br/>Postgres 17")]
  S3[("S3 and CDN<br/>files under stone/")]
  RT["Supabase Realtime<br/>when set up"]
  PAY["Payment companies<br/>when keys are set"]
  SU["Sutradhar<br/>the common office"]
  OT["Hand block and clay<br/>sister museums"]
  B --> N
  H --> N
  C --> N
  N -->|site = stone| PG
  N -->|presigned URLs| S3
  C -->|direct upload| S3
  B -->|sculptures| S3
  B <-->|lights, tours| RT
  N <-->|bills| PAY
  N -->|for staff| SU
  SU --> PG
  OT -->|own rows| PG
  OT --> S3
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  classDef gold fill:#FAEECD,stroke:#CD9200,color:#1E1B2E
  class N accent
  class PG,S3,RT,PAY,OT,SU gold
```

### Inside the mountain

Visitors come in from the south through the Cleft, a winding canyon, to the Ambulatory, a gallery bent all round the court.
The court is a star, 84 m from point to point, with walls 36 m high. The tower in its middle was never raised: it is what was
left when the court was cut away. Every hall has its door on the Ambulatory, and the ground steps down in the north to a pool
under the great fall. There are ten loops and no dead end.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TD
  CL(["The Cleft<br/>the way in"]) --> AM["The Ambulatory<br/>round the court"]
  AM --- CO["Court of the Monolith<br/>tower and moat"]
  CO --- SA["The Sanctum<br/>inside the tower"]
  subgraph West["West of the court"]
    MA["The White Gallery"]
    LO["The Lotus Court"]
    BZ["The Bazaar"]
  end
  subgraph East["East of the court"]
    NA["The Nave"]
    QU["The Quarry"]
    WS["The Workshop"]
  end
  AM --- MA
  AM --- BZ
  AM --- NA
  AM --- WS
  MA --- LO --- BZ
  NA --- QU --- WS
  AM --> HA["Hall of Pillars"]
  HA --- MO["Court of the Moon"]
  HA --- MN["Court of the Morning"]
  subgraph North["Round the water"]
    DE["The Descent<br/>stepwell and pool"]
    ST["The Star Chamber"]
    NC["The Nine Cells"]
    GR["The Gallery of Reliefs"]
    DR["The Dark Room"]
    CC["Court of the Colossus"]
  end
  HA --> DE
  DE --- ST
  DE --- NC
  DE --- GR
  GR --- DR --- CC
  AM -->|four stairs| UP["The Upper Walk<br/>bridge to the tower"]
  UP -->|two stairs| RI["The Rim<br/>43 m up"]
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  classDef gold fill:#FAEECD,stroke:#CD9200,color:#1E1B2E
  class CO accent
  class RI,SA gold
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/pipeline-film-dark.svg">
  <img src="docs/readme-kit/assets/pipeline-film-light.svg" width="100%" alt="The guided film, by day, evening and night: the Cleft and the court, the Workshop and the Bazaar, the Nave in evening sun, the Hall of Pillars at night, the reliefs and the colossus, and the Descent by day">
</picture>

| Picture quality | Chosen by Auto for | Stone textures | Edge smoothing | Mirror in the water | Sculpture close by |
|---|---|---|---|---|---|
| Low | phones with little memory or a weak chip, software renderers | 512 px | 2 samples | no | close copy within 9 m |
| Medium | other phones, integrated graphics | 1024 px | 4 samples | half size | whole scan within 7 m |
| High | discrete graphics, Apple chips | 2048 px | 4 samples | three quarters | whole scan within 14 m |
| Ultra | never, only by choice | as High | as High | as High | as High |

In *Auto* the machine's level is judged once, from the name and memory of its graphics chip (`detectTier()`), and the resolution
then follows the frame time. A level the visitor picks stays as picked: nothing gives way. Every frame is drawn whole, with no blending
of older frames. Bounced light is worked out beforehand and stored, so the walking view is not real-time ray tracing. The
photograph is a path tracer: it holds the view still and follows the light through 48 passes, or 96 on High.

The museum comes room by room, ahead of the visitor. While the entry screen shows, only the rooms that can be seen from the way in are downloaded: at most 125 MB
on Low and Medium, 143 on High. The others follow by themselves, those that will be seen soonest first: a room's stone and light, then its works as they look from
afar, then what shows only from close by. Whoever is quicker than the line is stopped where the picture is still whole, and a bar names the room and how far
it is. On Low, and with the browser's data saver on, close copies come as one walks. The whole scans, about 1,050 MB in all, arrive as one walks up to a work or opens it.

The files come straight from the museum's CDN. The first visit since the release of 31 December 2026, on High, from opening the page to *Enter*:

| Line | Before | Now |
|---|---:|---:|
| as it comes, PC with a graphics card | 87 and 99 s | 41 s |
| 6 Mbit/s | 252 s | 206 s |
| 3 Mbit/s | 493 s | 386 s |

On a slow line few files come at a time, and one that is lost is asked for again instead of ending the visit. If the CDN is away, the rooms and a small copy of every sculpture come
from the site itself. [How it works, and what was measured](docs/MUSEUM.md#a-slow-line-and-a-cdn-that-is-away).

## <img src="docs/readme-kit/assets/icons/layers.svg" width="32" align="top" alt="">&nbsp; Built with

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://skillicons.dev/icons?i=nextjs%2Creact%2Cts%2Cthreejs%2Cnodejs%2Cpostgres%2Csupabase%2Csqlite%2Caws%2Cvercel%2Cgithubactions&theme=dark&perline=11">
    <img src="https://skillicons.dev/icons?i=nextjs%2Creact%2Cts%2Cthreejs%2Cnodejs%2Cpostgres%2Csupabase%2Csqlite%2Caws%2Cvercel%2Cgithubactions&theme=light&perline=11" alt="Next.js, React, TypeScript, Three.js, Node.js, Postgres, Supabase, SQLite, AWS, Vercel, GitHub Actions">
  </picture>
</p>

| Layer | Stack |
|---|---|
| Scene | Three.js r188 on WebGL 2, with the museum's own shaders; three-mesh-bvh for touch and for the path-traced photograph; WebXR |
| App | Next.js 16 (App Router, Route Handlers), React 19.3, zustand 5 |
| Data | `pg` against Supabase Postgres 17, or `node:sqlite` locally; AWS SDK v3 for S3 |
| Sculpture | glTF Transform 4, meshoptimizer and sharp in `scripts/pieces`; three files for each work |
| Building | carved and lit by `scripts/world` into `public/world`; scanned stone, plants and skies from Poly Haven and ambientCG |
| Tooling | Node.js 26, TypeScript 7 for `typecheck` and TypeScript 6 for ESLint and `next build`, ESLint 10, `node:test` via `tsx` |

Every scan, texture, sky and survey is credited on [`/credits`](https://carved-mountain.vercel.app/credits), with its author and licence.

## <img src="docs/readme-kit/assets/icons/rocket.svg" width="32" align="top" alt="">&nbsp; Quick start

1. Install Node.js 26 and the dependencies. The sculptures are in the repository, so a clone is large: they are about 1.5 GB, and
   the earlier versions in the history come on top. `git clone --depth 1` leaves those out.

   ```bash
   npm install
   ```

2. Start the dev server. Nothing needs configuring: SQLite (`.data/museum.sqlite`) and disk media
   (`.data/media`) are created on the first request. `.env.example` lists the optional settings.

   ```bash
   npm run dev
   ```

3. Open the pages.

   | Address | What |
   |---|---|
   | `http://localhost:3000/` | landing page |
   | `http://localhost:3000/gallery` | the museum in 3D |
   | `http://localhost:3000/guide` | the whole museum as a page to read or print, without 3D |
   | `http://localhost:3000/bazaar` | the Bazaar as pages |
   | `http://localhost:3000/credits` | every scan, texture, sky and survey |
   | `http://localhost:3000/admin` | the curators' studio; dev login `admin@museum.local` / `admin12345` |

4. Check a change the way CI will.

   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

Controls: drag to look, click the floor to walk there, or use **WASD** with **Shift** to run; **Space** jumps and climbs, **C**
dives; click a work to walk up and open it, **E** for what is near; **M** map, **L** works, **T** things to do, **K** passport,
**P** photo, **U** seen from above, **H** help. The pointer is free; **V** holds it for those who like mouse look.

> [!CAUTION]
> `USE_REMOTE=1`, which the two older museums know, is refused here. A remote database or bucket opens only when it is
> named on purpose (`STONE_REMOTE_DB`, `STONE_REMOTE_MEDIA`): the live ones are shared with two other museums.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/divider-dark.svg">
  <img src="docs/readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

## <img src="docs/readme-kit/assets/icons/building-2.svg" width="32" align="top" alt="">&nbsp; Three museums, one database

This app, the hand block printing museum
([`virtual-walkthrough`](https://github.com/craftecosystem-ui/virtual-walkthrough)) and the clay pavilion
([`virtual-walkthrough-clay`](https://github.com/craftecosystem-ui/virtual-walkthrough-clay)) are three Vercel projects on one
Postgres database and one S3 bucket. `src/site.ts` says which museum a build is.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart LR
  ST["The Carved Mountain<br/>SITE.id = stone"]
  CL["Clay pavilion<br/>SITE.id = clay"]
  HB["Hand block museum<br/>SITE.id = hand-block"]
  subgraph PG["One Postgres database"]
    direction TB
    PS["Per site<br/>exhibitions, content, media,<br/>comments, analytics, activity"]
    MK["Stone only<br/>listings, enquiries, orders"]
    SH["Shared<br/>users, sessions,<br/>access list, migrations"]
  end
  ST -->|own rows only| PS
  CL -->|own rows only| PS
  HB -->|own rows only| PS
  ST --> MK
  ST --> SH
  CL --> SH
  HB --> SH
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  classDef gold fill:#FAEECD,stroke:#CD9200,color:#1E1B2E
  class ST accent
  class CL,HB,MK gold
```

| Rule | Why |
|---|---|
| A remote database or bucket must be named in `STONE_REMOTE_DB` or `STONE_REMOTE_MEDIA` | settings are easy to copy from a sister project by accident (`src/server/isolation.ts`) |
| Files are kept under `stone/` (`S3_PREFIX`) | they never land among another museum's |
| Every migration is additive, and an applied file is never edited | the other apps' deployed code keeps running, and the runner refuses a changed file |
| `MASTER_ADMIN_EMAILS` matches in all three deployments | each start re-syncs the shared list of masters |
| `LIVE_TOKEN_SECRET` and the live room are this museum's own | a docent's token counts here only |
| Meta keys this app owns start with `stone:` | seeding one site never counts as seeding another |
| Sutradhar, the common office, is forwarded from `/sutradhar` on each site | staff of every museum work in one place; with nothing set there, a museum is as it was made |

The full contract is in [docs/BACKEND.md](docs/BACKEND.md#three-museums-one-database).

## <img src="docs/readme-kit/assets/icons/shield-check.svg" width="32" align="top" alt="">&nbsp; Roles and security

| Role | Admin pages | Can |
|---|---|---|
| visitor | none | write in the guest book, keep works on every device |
| curator | Home, Checklist, Activity, Museum, Bazaar, Texts & other content, Exhibitions, Makers, Media library, Capture tools, Visitor prints | edit and publish the museum, run the Bazaar, upload media |
| admin | + Comments, Analytics, Errors, Users | + lift a hold on a work, moderate comments, manual roles, analytics retention |
| master | Users & access | + the access list; set by `MASTER_ADMIN_EMAILS` |

| Control | How |
|---|---|
| Passwords and sessions | scrypt; 32-byte tokens stored as SHA-256 hashes; 30-day `HttpOnly`, `SameSite=Lax` cookie |
| Google sign-in | ID token checked against Google's keys with `jose`, `aud` pinned to `GOOGLE_CLIENT_ID` |
| Access list | raises verified (Google) addresses only; worked out again on every sign-in and change |
| Requests | every admin route checks its role on the server; a foreign `Origin` is refused on writes |
| Database | TLS verified against the bundled Supabase root; row-level security on with no policies |
| Uploads | list of allowed types, 500 MB cap, random names, `nosniff`, no HTML or SVG |
| Payments | sums come from the stored bill; a bill is paid only when the payment company itself says so |
| Museum scans | never offered for sale; the three Egyptian works shown by permission are never handed over as files |
| Analytics | a random id for the tab; no IP, user agent or account; browsers that ask not to be tracked are not counted |

## <img src="docs/readme-kit/assets/icons/git-branch.svg" width="32" align="top" alt="">&nbsp; CI and deploy

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
  P([Push to main]) --> V["Verify<br/>types, lint, tests, build"]
  P --> T["Bazaar tests<br/>on Postgres 17"]
  P --> O["Opens and draws<br/>low, medium, high"]
  P --> S["Sculptures<br/>to the CDN"]
  V --> M["Migrate<br/>schema only"]
  T --> M
  O --> M
  M --> D["Vercel<br/>builds main"]
  S --> D
  D --> H{"This commit live,<br/>db = postgres?"}
  H -->|yes| L([Live])
  H -->|no| F["Fail the run"]
  L --> R["Play and trace<br/>the live museum"]
  PR([Pull request]) --> V
  PR --> T
  PR --> O
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  class D accent
```

| Workflow | Runs on | Does |
|---|---|---|
| `deploy.yml` | push to `main`, pull requests, by hand | typecheck, lint, tests and build, the Bazaar's tests on Postgres 17, and the built museum opened in Chrome at low, medium and high, which fails on a shader that does not compile, an error in the console or a black room; on `main` also the sculptures to the CDN, the migrations, Vercel's build through a deploy hook, and a check that the live site reports this commit. Every push to `main` is a full release, documentation too |
| `play.yml` | after a release, by hand | walks, swims and opens works on the live site with a real mouse, in the engines of Chrome, Safari and Firefox, and sends robots through the mountain |
| `trace.yml` | after a release, branches `check/…`, by hand | reads the brightness of every frame, to find blinks |
| `ci.yml` | pull requests, by hand | the unit tests on four machines at once, and the query-count tests against Postgres 17 |
| `pictures.yml` | branches `pictures/…`, by hand | takes the landing page's pictures again |
| `light.yml` | branches `look/light…` | bakes the light of the rooms on many machines at once; `after.yml` (`after/…`) then puts the bake in place and tests all that follows from it |
| `sight.yml`, `tables.yml` | branches `sight/…`, `tables/…` | make the table of what is seen from every floor, then every table that is worked out for one stone |
| `descent.yml` | branches `descent/…` | photographs the stairs of the Descent from the same places in the evening, by night and by day |
| `preview.yml`, `ui-preview.yml`, `more.yml` | branches `look/…`, `ui/…`, `more/…` | photographs new things, the interface, or the tour, close look and framed views before a release |
| `fit.yml`, `start.yml` | branches `fit/…`, `start/…` | the loading screen in every window size and language; times a first visit on Windows |
| `readme-check.yml` | README, `docs/`, `.claude/skills` or kit changes | kit assets match `kit.json`, SVG safety rules, xmllint, image budgets, every mermaid block renders on github.com, preview PNGs |

`node scripts/deploy/settings.mjs --check` says which settings are missing in AWS Parameter Store, GitHub or Vercel; it prints names,
never values.

## <img src="docs/readme-kit/assets/icons/book-open.svg" width="32" align="top" alt="">&nbsp; Documentation

| Question | Read |
|---|---|
| What is in the museum, and how do I place a work or change a room? | [docs/MUSEUM.md](docs/MUSEUM.md) |
| How are the stone, the light and the photograph made? | [docs/DESIGN.md](docs/DESIGN.md) |
| How do I change the plan or add a room? | [docs/PLAN.md](docs/PLAN.md) |
| What does the museum look like in plan and from the side? | [docs/DRAWINGS.md](docs/DRAWINGS.md) |
| What was the idea behind the present plan? | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| What can a visitor do, with which keys, links and switches? | [docs/VISITING.md](docs/VISITING.md) |
| Why do the controls feel as they do? | [docs/ERGONOMICS.md](docs/ERGONOMICS.md) |
| How do the backend, the studio, sign-in and deploy work? | [docs/BACKEND.md](docs/BACKEND.md) |
| What does each endpoint take and return? | [docs/API.md](docs/API.md) |
| How does the Bazaar take payment, once it may? | [docs/PAYMENTS.md](docs/PAYMENTS.md) |
| How do we scan a sculpture and bring it in? | [docs/CONTENT_CAPTURE.md](docs/CONTENT_CAPTURE.md) |
| What is still to be sent, decided or tried? | [docs/CONTENT_STILL_NEEDED.md](docs/CONTENT_STILL_NEEDED.md) |
| What do the three museums do, side by side? | [docs/FEATURES.md](docs/FEATURES.md) |
| What was found wrong, and what is still weak? | [docs/AUDIT.md](docs/AUDIT.md) |
| How do I take pictures and frame times on a computer with a graphics chip? | [docs/RUNBOOK.md](docs/RUNBOOK.md) |
| How do headsets and phones place the museum in a room? | [src/stone/xr/README.md](src/stone/xr/README.md) |
| How would I build the next walkthrough, for another craft? | [.claude/skills/walkthrough-build](.claude/skills/walkthrough-build/SKILL.md) |
| How do I measure and mend a slow or flickering walkthrough? | [.claude/skills/walkthrough-performance](.claude/skills/walkthrough-performance/SKILL.md) |
| How is this README built? | [docs/readme-kit/README_STYLE.md](docs/readme-kit/README_STYLE.md) |

## <img src="docs/readme-kit/assets/icons/activity.svg" width="32" align="top" alt="">&nbsp; Status

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/timeline-dark.svg">
  <img src="docs/readme-kit/assets/timeline-light.svg" width="100%" alt="The museum so far. 23 December: the first rooms, the museum online, the Bazaar's payments built. 24 December: twenty-two languages of India. 25 December: storm and moon, then the new building online with Sutradhar. Next: the workshop's answers">
</picture>

Production is [carved-mountain.vercel.app](https://carved-mountain.vercel.app), deployed from `main` by `deploy.yml`. All
186 works are on show. Of the workshop's fifteen pieces, twelve still say that the workshop has not confirmed them, and none has a
known size, maker or place. The Bazaar takes enquiries; its fifteen prices are the museum's own estimates and nobody can
pay one. Payment is built for Razorpay, Stripe and PayPal and is off until their keys are set. The twenty-two
languages beside English are drafts by a machine that no native speaker has read, and no real phone or headset has been tried by hand. The list
of what is still to come is in [docs/CONTENT_STILL_NEEDED.md](docs/CONTENT_STILL_NEEDED.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-kit/assets/footer-dark.svg">
  <img src="docs/readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
