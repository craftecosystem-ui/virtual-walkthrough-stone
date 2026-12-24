/** Whoever's scan is cut into the walls is named on the credits page, with its title, maker, licence and link. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
// @ts-expect-error a plain script
import { cutScans as cutFrom } from '../../scripts/world/carving.mjs'
import { bundledPieces } from '../../src/stone/content/seed'
import CARVED_FROM from '../../src/stone/world/carved-from.json'
import CARVING from '../../src/stone/world/carving.json'
import { ZONES } from '../../src/stone/world/plan'
import SOURCES from '../../src/stone/world/sources.json'

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'credits-')), 'stone.sqlite'); for (const k of ['DATABASE_URL', 'USE_REMOTE', 'S3_BUCKET', 'VERCEL']) delete process.env[k] // read when the page is first asked for
const cutScans = cutFrom as () => string[], page = async () => (await (await import('../../app/credits/page')).default({ searchParams: Promise.resolve({}) })) as Node
type Carved = { title: string; author: string; license: string; url?: string; pieces: string[]; rooms: string[] }
const LIST = CARVING as Record<string, Carved>, sources = { ...SOURCES, ...CARVED_FROM } as Record<string, { title: string; url: string; license: string }>
type Node = { type?: unknown; props?: Record<string, unknown> } | string | number | boolean | null | undefined | Node[]
/** All rows of a page's lists: their words and their links. */
function rows(n: Node, out: { words: string; links: string[] }[] = []) {
  const say = (x: Node): string => (x === null || x === undefined || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(say).join('') : typeof x === 'object' ? say(x.props?.children as Node) + '|' : String(x))
  const links = (x: Node): string[] => (Array.isArray(x) ? x.flatMap(links) : x && typeof x === 'object' ? [...(typeof x.props?.href === 'string' ? [x.props.href] : []), ...links(x.props?.children as Node)] : [])
  if (Array.isArray(n)) for (const x of n) rows(x, out)
  else if (n && typeof n === 'object') { if (n.type === 'li') out.push({ words: say(n), links: links(n) }); else rows(n.props?.children as Node, out) }
  return out
}

test('no scan that the carvers cut from is missing from the list', () => {
  const cut = cutScans(); assert.ok(cut.length > 30, `only ${cut.length} found: the carvers' scripts are written another way now`)
  assert.deepEqual(cut.filter((id) => !LIST[id]), [], 'run npx tsx scripts/world/carving.mjs')
  assert.deepEqual(Object.keys(LIST).filter((id) => !cut.includes(id)), [], 'named, but nothing is cut from it')
})
test('everything on the list may be used, is said as its source page says it, and stands in a room', () => {
  const own = new Set(bundledPieces().filter((p) => p.license === 'Workshop').map((p) => p.id)), rooms = new Set<string>(ZONES.map((z) => z.id))
  for (const [id, q] of Object.entries(LIST)) {
    assert.ok(q.title && q.author, id); assert.ok(q.pieces.length && q.rooms.length && q.rooms.every((r) => rooms.has(r)), `${id}: ${q.rooms}`)
    if (own.has(id)) { assert.equal(q.license, 'Workshop', id); continue }
    assert.match(q.license, /^CC(0| BY 4\.0)$/, id); assert.deepEqual([q.title, q.url, q.license], [sources[id].title, sources[id].url, sources[id].license], id)
  }
})
test('the credits page names each with title, maker, licence and link', async () => {
  const all = rows(await page())
  for (const [id, q] of Object.entries(LIST)) {
    const mine = all.filter((r) => r.words.includes(q.title) && r.words.includes(`${q.author}. `) && r.words.includes(q.license)); assert.equal(mine.length, 1, `${id}: ${mine.length} rows`)
    if (q.url) assert.ok(mine[0].links.includes(q.url), id); if (q.license.startsWith('CC')) assert.ok(mine[0].links.some((l) => l.startsWith('https://creativecommons.org/')), id)
  }
})
test('stones and plants set out in the open are named as well', () => {
  // the grass and the sledge are made by scripts here; the sledge wears a photographed wood
  const text = fs.readFileSync('app/credits/page.tsx', 'utf8'), made: Record<string, string | null> = { tussock: null, sledge: 'rough_wood' }
  for (const f of fs.readdirSync('public/world').filter((x) => x.startsWith('prop-'))) { const n = f.slice(5).split('.')[0], from = n in made ? made[n] : n; if (from) assert.ok(text.includes(`PH + '${from}'`), f) }
})
