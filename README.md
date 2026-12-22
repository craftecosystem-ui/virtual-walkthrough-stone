# The Carved Mountain

A museum of stone you walk through in the browser: a palace cut out of one mountain, with a tower standing in its
court, a hall of sixty-four pillars, a vaulted nave, a white marble gallery and a stepwell with a waterfall. The
sculpture is scanned from the workshop's collection and from museums that share their scans openly. Any piece can be
opened and turned in the light of its own room.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000, with SQLite and local files in .data/
npm run build && npm start -- -p 3100
```

Node 24. No environment variables are needed. `.env.example` lists the optional ones.

| Address | What it is |
|---|---|
| `/` | Landing page |
| `/gallery` | The museum in 3D |
| `/guide` | The whole museum as a readable, printable page, without 3D |
| `/credits` | Every scan, texture, sky and survey, with authors and licences |
| `/admin` | The curators' studio |
| `/qr/object/<id>`, `/qr/zone/<id>` | Printable labels that open a work or a room |

## Check it

```bash
npm run typecheck
npm run lint
npm test
```

## Where things are

| Path | What it holds |
|---|---|
| `src/stone/world` | The plan of the mountain and the collection. Pure data: the carver, the light, walking, the map and the studio all read it |
| `scripts/world` | Carves the rooms from the plan and traces their light into `public/world` |
| `scripts/pieces` | Prepares each scan at three levels of detail in `public/pieces` |
| `src/stone/engine` | The renderer |
| `src/stone/ui` | Everything drawn over the picture: entry, labels, plan, time of day, film, options |
| `src/stone/sky` | Where the sun stands for the visitor, and the light that gives |
| `src/stone/sound` | The soundscape and the spoken captions |
| `src/stone/making` | The Workshop’s animated demonstrations |
| `src/stone/games` | The five games |
| `src/stone/market`, `app/bazaar` | The Bazaar: listings, basket, enquiries. No payment is taken |
| `src/stone/content` | What is on show: rules, loading and the studio's live preview |
| `src/admin`, `src/server`, `app/api` | The studio and its server |

[docs/DESIGN.md](docs/DESIGN.md) explains how the stone, the light and the photograph are made. [docs/VISITING.md](docs/VISITING.md) describes the controls, links, URL switches and accessibility.

## Its own site, its own data

This repository started as a copy of the clay pavilion. It must never write to that museum's site, database or bucket:

- `src/site.ts` gives it its own id (`stone`), exhibition, live room and key prefix.
- `src/server/isolation.ts` refuses a remote database or bucket unless it is allowed here by name.
- No workflow deploys or migrates anything. `.github/workflows/deploy.yml` only checks the code.
- `vercel.json` keeps automatic deployments off, and there is no default media address in `next.config.ts`.

## Licences

Scans marked CC BY 4.0 must stay credited wherever they are shown; `/credits` and each work's panel do that. Three
Egyptian statues whose pages ask for study use only are shown with permission, as the museum's owner states
(`cleared` in `src/stone/world/sources.json`).
