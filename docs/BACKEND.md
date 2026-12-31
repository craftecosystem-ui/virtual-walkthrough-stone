<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/divider-dark.svg">
  <img src="readme-kit/assets/divider-light.svg" width="100%" alt="">
</picture>

# <img src="readme-kit/assets/icons/server.svg" width="32" align="top" alt="">&nbsp; Backend and studio

The museum can be walked without any server, from the collection built into the app. The same Next.js app also hosts a
backend: the works, labels and film as drafts and releases, the Bazaar, a media library, makers, visitor accounts
(kept works, guest book), anonymous visit counts, error reports and the curators' studio. The server began as a copy of the
clay pavilion's; the museum's releases, the Bazaar, payments and the storage guard are its own. This build answers for `site = 'stone'` only. Every endpoint is in [API.md](API.md).

| Section | What it covers |
|---|---|
| [Two modes](#two-modes) | SQLite and disk locally, Postgres and S3 in production |
| [Where things live](#where-things-live) | the server code map and the tables |
| [The studio](#the-studio) | pages and roles |
| [Roles and the access list](#roles-and-the-access-list) | who may do what, and how it is decided |
| [Google sign-in](#google-sign-in) | setting up the OAuth client |
| [The museum's content, drafts and releases](#the-museums-content-drafts-and-releases) | drafts, publishing, holds, going back, stale saves |
| [The Bazaar's server](#the-bazaars-server) | listings, enquiries, bills |
| [Exhibitions, makers and analytics](#exhibitions-makers-and-analytics) | several exhibitions, makers, heat maps, retention |
| [Sutradhar, the common office](#sutradhar-the-common-office) | what curators set for every museum in one place |
| [Three museums, one database](#three-museums-one-database) | what is shared and what keeps them apart |
| [Deploy](#deploy) | GitHub Actions, the CDN, Vercel, settings |
| [Security](#security) | the controls in one table |

## Two modes

| | Local (default) | Production |
|---|---|---|
| Database | SQLite through Node's own `node:sqlite` → `.data/museum.sqlite` (`DB_PATH`) | Supabase Postgres 17 through `DATABASE_URL`, TLS verified |
| Media | disk → `.data/media/<folder>/…` (`MEDIA_DIR`), served at `/media/…` | S3 (`S3_BUCKET`, `AWS_REGION`, `S3_PUBLIC_BASE_URL`, `S3_PREFIX`) with presigned direct uploads |
| Sculptures | `public/pieces` | the same files on the CDN, one folder for each release |
| Hosting | `npm run dev`, or `npm run build && npm start` | Vercel, pages and Route Handlers as Node functions in `bom1` |

`DATABASE_URL` switches the database and `S3_BUCKET` the storage. Each is refused unless `STONE_REMOTE_DB` or
`STONE_REMOTE_MEDIA` names that same database or bucket, and `S3_PREFIX` must start with `stone/` (`src/server/isolation.ts`). `USE_REMOTE`,
the switch of the older museums, is refused altogether. The live values sit in `.env.local` as `LIVE_<NAME>`, which the app never reads. Every
variable is explained in `.env.example`; the payment keys are in [PAYMENTS.md](PAYMENTS.md).

On the first API request the server makes sure the `stone-mountain` exhibition exists, seeds it from the bundled content and creates the admin account.
Away from Vercel it also applies the migrations by itself.

> [!CAUTION]
> Never run `vercel env pull .env.local`: it overwrites the file and brings the settings of the shared production database onto
> your computer.

```bash
npm run db:migrate                     # apply supabase/migrations, or create the SQLite file; seed if empty; re-sync staff roles
npm run db:migrate -- --schema-only    # migrations only, as CI runs it
```

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TB
  R["Request<br/>app/api/**/route.ts"] --> W["route() wrapper<br/>src/server/http.ts"]
  W --> O{"Same origin<br/>on a write?"}
  O -->|no| X["403"]
  O -->|yes| A{"Role enough?"}
  A -->|no| Y["401 or 403"]
  A -->|yes| H["Handler<br/>src/server/handlers"]
  H --> D[("Db<br/>Postgres or SQLite")]
  H --> S[("Storage<br/>S3 or disk")]
  H --> L["Activity log<br/>same transaction"]
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  classDef gold fill:#FAEECD,stroke:#CD9200,color:#1E1B2E
  class H accent
  class D,S gold
```

## Where things live

| Path | What |
|---|---|
| `app/api/**/route.ts` | thin Route Handlers, one for each endpoint |
| `app/media/[...path]` | local media with Range and ETag; redirects to S3 in S3 mode |
| `app/admin/`, `src/admin/` | the studio and its client app; the museum and Bazaar pages are in `src/admin/pages/stone` |
| `src/site.ts` | which museum this build is: id, exhibition, live room, meta prefix |
| `src/server/isolation.ts` | which database and bucket may be opened |
| `src/server/db/` | the `Db` interface, Postgres (`pg`), SQLite (`node:sqlite`) and the migrations runner |
| `src/server/storage.ts` | local disk and S3 with presigned PUT |
| `src/server/auth.ts` | scrypt passwords, sessions, roles, the access list |
| `src/server/contentStore.ts` | content rows, revisions, conflicts, seeding |
| `src/server/stone.ts` | the museum's draft, releases and going back |
| `src/server/sutradhar.ts`, `src/stone/sutradhar`, `src/museum/sutradhar` | what is read from Sutradhar's tables, and the list of what may be set |
| `src/server/payments.ts`, `src/server/handlers/orders.ts` | the payment companies, and bills |
| `src/server/audit.ts` | the activity log |
| `src/server/handlers/` | one file for each area of the API |
| `src/stone/content`, `src/stone/market` | the rules, run in the browser while typing and again on the server |
| `supabase/migrations/` | the Postgres schema, mirrored for SQLite in `src/server/db/sqlite.ts` |

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
erDiagram
  EXHIBITIONS ||--o{ CONTENT_ITEMS : holds
  CONTENT_ITEMS ||--o{ CONTENT_REVISIONS : "keeps history"
  MARKET_LISTINGS ||--o{ MARKET_REVISIONS : "keeps history"
  MARKET_ENQUIRIES |o--o{ MARKET_ORDERS : "billed as"
  MARKET_ORDERS ||--o{ MARKET_ATTEMPTS : "paid by"
  USERS ||--o{ SESSIONS : "signs in"
  USERS ||--o{ FAVORITES : keeps
  USERS ||--o{ COMMENTS : writes
  CONTENT_ITEMS {
    text exhibition_id
    text collection
    text id
    jsonb json
    text updated_by
  }
  MARKET_LISTINGS {
    text site
    text id
    jsonb draft
    jsonb live
    int archived
  }
  MARKET_ORDERS {
    text id
    text ref
    text state
    text currency
    bigint amount
  }
```

Other tables: `meta`, `artisans`, `media`, `visitor_prints`, `analytics_events`, `analytics_heat`, `analytics_batches`,
`client_error_groups`, `client_errors`, `access_list`, `audit_log` and `_museum_migrations`. Per-site tables carry a `site` column. A sculpture is
a row of `content_items` in the collection `objects` with the kind `stone-piece`.

## The studio

| Group | Page | From role | What it does |
|---|---|---|---|
| Overview | Home | curator | counts, the exhibition's state and the latest activity |
| | Checklist | curator | what each item still lacks, with a CSV |
| | Activity | curator | the activity log, filtered to what the role may read |
| Content | Museum | curator | sculptures, film, opening hour and releases, with the museum itself in a frame beside the form |
| | Bazaar | curator | listings, enquiries and bills |
| | Texts & other content | curator | exhibition and welcome text, and the collections kept from the older museums |
| | Exhibitions | curator | create, duplicate, publish and set the default (admin) |
| | Makers | curator | maker profiles and where they are used |
| Media | Media library | curator | searchable media, with a check of where a file is used before it is deleted |
| | Capture tools | curator | 3D scan import and deep zoom tiling, in the browser |
| Visitors | Visitor prints | curator | a review queue kept from the older museums; nothing in this museum sends to it |
| | Comments | admin | hide, show and delete lines of the guest book |
| Insights | Analytics | admin | heat map on the plan, film funnel, attention, CSV, retention |
| | Errors | admin | grouped faults from visitors' browsers |
| Settings | Users (Users & access for master) | admin | manual roles; the access list for master admins |

## Roles and the access list

| Role | Can |
|---|---|
| visitor | kept works on every device, the guest book, comments |
| curator | edit and publish the museum, the Bazaar, exhibitions' texts and makers; upload and delete media |
| admin | + lift a hold, reset content, moderate comments, analytics, errors, the user list and manual roles |
| master | + the access list; every verified account whose email is in `MASTER_ADMIN_EMAILS` (else `MASTER_ADMIN_EMAIL`, then `ADMIN_EMAIL`) |

Every admin route checks the role on the server (`requireCurator()`, `requireAdmin()`, `requireMaster()` in `src/server/http.ts`;
401 signed out, 403 too low). The studio only hides what a role cannot use. Users, sessions and the access list are shared with the other two museums,
so a person has the same role in all three. The session cookie belongs to each address, so one signs in at each.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
flowchart TD
  S([Sign-in or list change]) --> M{"Email in<br/>MASTER_ADMIN_EMAILS?"}
  M -->|yes| MA["master"]
  M -->|no| V{"Verified address?<br/>Google or env admin"}
  V -->|yes| AL["max of access-list role<br/>and manual role"]
  V -->|no| MR["visitor, until it is proved"]
  classDef accent fill:#762CB1,stroke:#5F1C93,color:#FFFFFF
  class AL accent
```

The access list holds emails (`person@example.org`) or whole domains (`@example.org`) with the role they grant. Its roles apply only to
verified addresses, because signing up with a password does not prove that an address is one's own. The effective role is worked out again at every sign-in, whenever
the list changes and at start-up.

In development only, `admin@museum.local` / `admin12345` is created with a warning. When `ADMIN_EMAIL` and `ADMIN_PASSWORD` are both set, that
account is created and its password is set again at every start, which signs it out everywhere when the password differs. In production no default
admin is ever created.

## Google sign-in

*Sign in with Google* appears when `GOOGLE_CLIENT_ID` is set. The browser posts Google's ID token to `POST /api/auth/google`; the server checks it with
`jose` against Google's keys (signature, issuer, audience, expiry, `email_verified`), finds or makes the user, sets the cookie and applies the access list.

1. Google Cloud Console → *APIs & Services* → *Credentials* → the **Web application** client.
2. *Authorised JavaScript origins*: add `https://carved-mountain.vercel.app`, and the dev address for local work. No redirect URIs.
3. Put the client id in `GOOGLE_CLIENT_ID`.

Whether the live address has been added cannot be seen from the code; it is on the list in [CONTENT_STILL_NEEDED.md](CONTENT_STILL_NEEDED.md#services-and-settings).

## The museum's content, drafts and releases

Everything a curator edits on the *Museum* page is a draft. Visitors get the last published release from `GET /api/stone/content`, or the
museum the app was built with when no server answers within four seconds.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
stateDiagram-v2
  [*] --> Draft: a curator saves
  Draft --> Checked: rules run on the server
  Checked --> Draft: something blocks it
  Checked --> Live: publish
  Live --> Old: a newer release
  Old --> Live: put back, as a new release
  Old --> Draft: taken back as the draft
  Live: The release visitors see
  Old: One of the last 60
```

| Rule | How |
|---|---|
| What blocks publishing | two works on one stand, a work into a wall or out of reach, no model, licence or credit, CC BY without a link, a file over 60 MB, ivory and the like (`src/stone/content/check.ts`, `fit.ts`) |
| Publish exactly what was seen | the studio sends the digest of the draft it showed; a draft that has changed since answers 409 |
| Hold | a work on hold leaves the public museum as soon as it is saved, and no older release brings it back. Only an admin lifts it, with a material, a confirmation and a reason |
| Uploaded models | the server measures them from the file; sizes sent by a browser are ignored |
| New works in a build | are offered in the studio; nothing a curator changed or deleted is touched |
| Freshness | the public answer is cached for 15 seconds at the edge |

Each save, delete and restore is kept as a revision (the last 100 for an item), and each change writes one line to the activity log. An
editor sends the stamp it loaded as `X-Expected-Updated-At`, so a save that would overwrite a colleague's newer one is refused:

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
sequenceDiagram
  autonumber
  participant A as Curator A
  participant B as Curator B
  participant API
  A->>API: GET the studio's stamps
  B->>API: GET the studio's stamps
  B->>API: PUT piece, expected = t1
  API-->>B: saved, updatedAt = t2
  A->>API: PUT piece, expected = t1
  API-->>A: 409 conflict, current piece, t2, B
  Note over A,API: A sees both versions and chooses
```

The details, for a developer, are in [src/stone/content/README.md](../src/stone/content/README.md).

## The Bazaar's server

| Part | How |
|---|---|
| Listings | a draft and a published copy in one row, with the last 50 versions. A listing that names a piece is checked against that piece each time it is read, so a hold takes it out of the Bazaar at once |
| Enquiries | the only table with visitors' names and addresses. Curators read them; they are never logged, and deleting one removes it for good |
| Bills | `market_orders` and `market_attempts` hold sums and the companies' own numbers, and no person |
| Paying | on the company's own page; `settle` in `src/server/handlers/orders.ts` asks the company and is the only place where something becomes paid |

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
sequenceDiagram
  autonumber
  participant V as Visitor
  participant M as Museum
  participant W as Workshop
  participant P as Payment company
  V->>M: Enquiry, no price in it
  M-->>V: A short number
  W->>M: Writes the bill
  W->>V: Sends the link itself
  V->>M: Opens the bill, chooses how to pay
  M->>P: Makes a payment page
  V->>P: Pays there
  P->>M: Signed notice
  M->>P: Asks how it stands
  P-->>M: Paid, sum and currency
```

No company is offered until its keys are set: [PAYMENTS.md](PAYMENTS.md).

## Exhibitions, makers and analytics

| Feature | How |
|---|---|
| Several exhibitions | one building, several exhibitions. The default, `stone-mountain` ("The Carved Mountain"), opens at `/gallery`, others at `/gallery/<slug>` |
| Makers | profiles in `artisans`; `/makers/<id>` is a maker's page. The seeded stand-ins are hidden from visitors |
| Visit counts | rooms, works and the film, and a position every 2 seconds that is summed into cells of half a metre on arrival and never stored raw (`src/stone/visits.ts`) |
| Batches once | each batch carries an id, and the server stores each id once, so a lost reply never counts twice |
| Retention | counts older than the setting (180 days by default) are deleted at most once a day; also `POST /api/admin/analytics/cleanup`, or with `CRON_SECRET` from a scheduled job |
| Faults | the museum page reports a lost graphics context, a failed load and a broken panel to `POST /api/errors`; `NEXT_PUBLIC_SENTRY_DSN` also sends them to Sentry |

## Sutradhar, the common office

Sutradhar is a program of its own, for the curators of all the museums, at `sutradhar-museums.vercel.app`. Each museum forwards `/sutradhar` to it, so staff
reach it from the site they work on: from the studio's header and from the account's menu. The studio (`/admin`) stays as it is.

| Part | How |
|---|---|
| What can be set | light, sky and weather, walking, picture quality, sound, rooms, walks and film (of the guided tour the stops, their order, seconds and recordings), what stays in sight of a cropped picture, the Bazaar, the pages, and the words of each language; for the museum, an exhibition, a room or a work where that makes sense. The one list is `src/stone/sutradhar/settings.ts` |
| Order | what a visitor has chosen on the device goes before what a curator has set, and that before what the code has |
| With nothing set | nothing is asked and nothing is different |
| Drafts | `?preview=<token>` shows them to whoever holds a link that Sutradhar has signed; it holds for an hour at most |
| Its window | `?review` lets Sutradhar show the museum beside its forms. Only `/gallery` may be framed, and only by the address named when the site is built |

| Variable | Effect |
|---|---|
| `SUTRADHAR_URL` | read when the site is built: forwards `/sutradhar` and shows the links to staff |
| `NEXT_PUBLIC_SUTRADHAR_ORIGIN` | read when the site is built: the address that may frame `/gallery` |
| `SUTRADHAR_VALUES=1` | reads what has been set, from `sd_values` in the shared database |
| `SUTRADHAR_PREVIEW_SECRET` | checks the signature of the links to drafts; the same as in Sutradhar |

## Three museums, one database

This app, [`virtual-walkthrough`](https://github.com/craftecosystem-ui/virtual-walkthrough) (hand block printing) and
[`virtual-walkthrough-clay`](https://github.com/craftecosystem-ui/virtual-walkthrough-clay) are three Vercel projects that share one Supabase
database and one S3 bucket.

| Concern | Rule |
|---|---|
| Site scoping | exhibitions, makers, media, comments, favourites, analytics, errors, revisions, the activity log and the Bazaar carry `site`; every query filters by it. Content items are scoped through their exhibition |
| Shared on purpose | users, sessions, the access list and the migration ledger |
| Files | under `stone/` in the bucket; the sculptures of each release under `stone/assets/<release>/` |
| Meta keys | begin with `stone:` |
| Seeding | this app creates `stone-mountain` on its first start and seeds only into it. Exhibition slugs and maker ids are unique across all three, and a clash is a 409 |
| The same in all three | `DATABASE_URL`, `S3_BUCKET`, `S3_PUBLIC_BASE_URL`, `AWS_REGION`, `MASTER_ADMIN_EMAILS`. A different list of masters makes each start undo the others. `ADMIN_EMAIL` and `ADMIN_PASSWORD`, if set here, must also be the same |
| This museum's own | `S3_PREFIX`, `LIVE_TOKEN_SECRET`, the live room (`stone-mountain`), `NEXT_PUBLIC_SITE_URL`, the payment keys |
| Migrations | additive, with constant defaults. An applied file is never edited: the runner keeps each file's sha256, refuses to start on a changed one and warns of one this build lacks. The two for the Bazaar exist only here |
| Start order | this app does not create its exhibition while the hand block museum has served the database and has not recorded that it knows about sites (`sites_aware:hand-block`) |

## Deploy

A push to `main` runs `.github/workflows/deploy.yml`, whatever the push changes.

```mermaid
%%{init: {"theme":"base","fontFamily":"Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif","themeVariables":{"fontSize":"15px","primaryColor":"#F2E9FE","primaryTextColor":"#1E1B2E","primaryBorderColor":"#9148D2","secondaryColor":"#FAEECD","secondaryTextColor":"#1E1B2E","secondaryBorderColor":"#CD9200","tertiaryColor":"#F3F1FA","tertiaryTextColor":"#1E1B2E","tertiaryBorderColor":"#A7A3BC","mainBkg":"#F2E9FE","nodeBorder":"#9148D2","nodeTextColor":"#1E1B2E","lineColor":"#AA69E9","textColor":"#857F9E","edgeLabelBackground":"#F9F5FF","clusterBkg":"#F9F5FF","clusterBorder":"#D6B6FB","titleColor":"#762CB1","noteBkgColor":"#FAEECD","noteTextColor":"#1E1B2E","noteBorderColor":"#CD9200","actorBkg":"#F2E9FE","actorBorder":"#9148D2","actorTextColor":"#1E1B2E","actorLineColor":"#AA69E9","signalColor":"#AA69E9","signalTextColor":"#857F9E","labelBoxBkgColor":"#F2E9FE","labelBoxBorderColor":"#9148D2","labelTextColor":"#1E1B2E","loopTextColor":"#857F9E","activationBkgColor":"#E7D5FE","activationBorderColor":"#9148D2","sequenceNumberColor":"#FFFFFF","transitionColor":"#AA69E9","transitionLabelColor":"#857F9E","stateLabelColor":"#1E1B2E","stateBkg":"#F2E9FE","compositeBackground":"#F9F5FF","compositeTitleBackground":"#F2E9FE","attributeBackgroundColorOdd":"#FFFFFF","attributeBackgroundColorEven":"#F9F5FF","relationColor":"#AA69E9","relationLabelBackground":"#F9F5FF","relationLabelColor":"#1E1B2E"}}}%%
sequenceDiagram
  autonumber
  participant G as GitHub Actions
  participant C as S3 and CDN
  participant D as Shared Postgres
  participant V as Vercel
  G->>G: Types, lint, tests, build, Postgres
  G->>G: The museum opens and draws, three levels
  G->>C: This release's sculptures, if new
  G->>D: Migrations, schema only
  G->>V: Deploy hook, build main
  V->>C: Is this release there?
  V->>V: Build without the sculptures
  G->>V: /api/health until this commit is live
  G->>V: Every page, one sculpture
```

| Part | How |
|---|---|
| Sculptures | `scripts/deploy/pieces.mjs` names a release by a hash of the files and copies it once. An older deployment keeps its own release. If the CDN lacks it, the Vercel build stops with a message and the live site stays as it is; `SCULPTURES=inside` puts the files into the deployment all the same. The light copies and the lists, 33 MB, always go into it, under `/spare/<release>/` (`scripts/deploy/spare.mjs`), for when the CDN is away |
| Rooms | `scripts/deploy/world.mjs` does the same for `public/world`, in a release of its own, and packs the shapes once with brotli. The files stay in the deployment too: a visitor whom the CDN does not answer, also when asked whether it is there, gets them from the site for the next 5 minutes ([how that is found out](MUSEUM.md#a-slow-line-and-a-cdn-that-is-away)). The build asks the CDN for every file (there, right length, type, packing, readable from another address) and stops with a message if one is wrong; `WORLD=inside` builds without the CDN |
| Vercel | `git.deploymentEnabled` is off in `vercel.json`; only the hook starts a build of `main` |
| Pull requests | are checked; they get no preview deployment |
| Before a large release | [the order of its steps](#a-release-with-new-sculptures) |
| Settings | `node scripts/deploy/settings.mjs` sends the `LIVE_<NAME>` values to AWS Parameter Store, GitHub and Vercel; `--check` says which are missing. It prints names only |
| Taking a release back | *Museum → Releases* for content; for code, revert on `main` or promote an older deployment in Vercel. A migration is not taken back |
| One Node process | `npm run build && npm start` with SQLite on a disk that lasts, behind HTTPS |

### A release with new sculptures

The order matters: the build stops when the CDN does not hold the sculptures of its own release, GitHub refuses a push over 2 GB, and
every push to `main` starts a deployment. So the files go first, and `main` moves once, at the end.

1. **Look, and send nothing.** On the commit that is to go out, in a clean folder (`git status` says nothing):

   ```bash
   node scripts/deploy/pieces.mjs dry
   ```

   It opens every file in `public/pieces`, checks that each work has its five files and each model is whole, lets the two copy commands say
   what they would send, and names the release. It needs the `aws` command and no key. Typecheck, lint, tests and build must pass as well.
2. **The sculptures to the CDN.** From a machine that has the museum's own settings (`S3_BUCKET`, `S3_PREFIX=stone/`, `S3_PUBLIC_BASE_URL`,
   `AWS_REGION` and a key), on the same commit:

   ```bash
   node scripts/deploy/pieces.mjs send
   ```

   Files go into a folder of their own under `stone/assets/<release>/`, so the museum that is online does not notice. `complete.txt` goes last; if
   the copy breaks off, run it again. Afterwards `<S3_PUBLIC_BASE_URL>/stone/assets/<release>/complete.txt` gives the number of files that `dry` gave.
   Without such a machine leave this step out: the job *sculptures to the CDN* does the same after step 4, and the build waits for it.

   **The rooms**, whenever a file in `public/world` has changed, with the same settings:

   ```bash
   node scripts/deploy/world.mjs dry
   node scripts/deploy/world.mjs send
   ```

   `dry` packs and says what would be sent; read it first. `send` copies, fetches every file again as a browser would, compares its fingerprint, and closes the release only if all are the same; if it breaks off, run it again.
   `check` compares once more at any time and needs no key. Nothing sends the rooms by itself: without this step the job stops before the database and the build.
3. **The commits to GitHub in parts under 2 GB**, to a branch that starts nothing, never to `main`:

   ```bash
   git fetch origin
   git rev-list --objects --disk-usage origin/main..HEAD                   # bytes still to go; under 1,900,000,000 one part will do
   git rev-list --reverse --first-parent origin/main..HEAD                 # else choose commits in between, each less than that after the last:
   git rev-list --objects --disk-usage <commit> ^origin/main               # the first part, then <next commit> ^<commit>
   git push origin <commit>:refs/heads/release/parts                       # each in turn, HEAD last
   ```

   No file may be over 100 MB; `dry` says so for the sculptures. A single commit over 2 GB cannot be sent and must be made as two.
4. **`main`, once.** By a pull request from `release/parts`, or `git push origin HEAD:main`. All files are there already, so it takes seconds. It starts
   `deploy.yml`: checks, sculptures (*already on the CDN* after step 2), migrations, then Vercel's build, then the look at the live site.
5. **Afterwards.** The job's last step says that the live site reports this commit; `play.yml` and `trace.yml` follow by themselves. Then delete the
   branch: `git push origin --delete release/parts`.

If the build stops with *the sculptures of release … are not on the CDN*, the site that is live has not changed: do step 2 on that very commit, or run
`deploy.yml` again by hand. The name comes from the files, so one changed file makes another release, and all of it is sent again.

## Security

| Area | Control |
|---|---|
| Passwords | scrypt, N=16384, r=8, p=1, 16-byte salt |
| Sessions | 32-byte random tokens, only the SHA-256 stored; 30-day `stone_session` cookie, `HttpOnly`, `SameSite=Lax`, `Secure` in production |
| Rate limits | for each server process: sign-in 10 a minute, Google 20 a minute, comments 5 a minute for a user, enquiries 5 in ten minutes, paying 12 in ten minutes |
| CSRF | a write with a foreign `Origin` is refused, on top of SameSite |
| Uploads | jpg, png, webp, glb, gltf, mp4, webm, mp3, ogg, wav, m4a; 500 MB; random names; `nosniff`; no HTML or SVG |
| Database | the server's certificate is checked against the Supabase root the app carries; row-level security on with no policies, so the public key reads nothing |
| Storage | a remote database or bucket opens only when it is named on purpose |
| Payments | sums from the stored bill; signed notices; the company is asked before anything is marked as paid |
| Pages | HSTS, `nosniff`, no framing by other sites, except `/gallery` by Sutradhar when its address is named; the studio cannot be framed at all |
| Visit counts | a random id for the tab; no IP, user agent or account; `Do Not Track` and Global Privacy Control are honoured |
| Personal data | `/privacy` says in plain words what is kept |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-kit/assets/footer-dark.svg">
  <img src="readme-kit/assets/footer-light.svg" width="100%" alt="Made for the people who make things by hand. DC Handicrafts, IIT Kharagpur, The Carved Mountain.">
</picture>
