/**
 * What curators can set in Sutradhar (src/stone/sutradhar/settings.ts). Pins that every setting is really read, that with nothing
 * set the museum is as it was made, that nothing wrong gets in, and that no module reads one before it is there.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { afterEach, it } from 'node:test'
import * as THREE from 'three'
import { cleanRows, held, hold, LINES, ONLY, REACH, setting, settingIn, SETTINGS, settingsTurn, stand, touched, wrong } from '../../src/stone/sutradhar/settings'
import { cloudUniform, overcast, graded, Lights, ofGrade, ownLight, ownRoom, tuned, warmer } from '../../src/stone/sutradhar/light'
import { noFlame } from '../../src/stone/engine/alight'
import { phaseAt, shaded } from '../../src/stone/sutradhar/tweak'
import { HOURS, lightAt } from '../../src/stone/sky/sun'

/** Groups with a line for every text there is. */
const TEXTS = ['words', 'front']
const root = path.resolve(import.meta.dirname, '../..')
const groups = Object.entries(SETTINGS) as unknown as [keyof typeof SETTINGS, { fields: Record<string, { built: unknown; kind: string }> }][]
const files = (d: string): string[] => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []))
const code = new Map([...files('src'), ...files('app')].map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]))
const row = (key: string, json: unknown, scope = 'museum') => ({ scope, key, json })
afterEach(() => { hold(undefined); stand({ room: undefined, hour: undefined, lang: undefined, quality: undefined }) })

it('reads every setting it offers, and for every place it says', () => {
  const all = [...code].filter(([f]) => !/sutradhar\/(settings|lines)\.ts$/.test(f)).map(([, s]) => s).join('\n')
  // the texts are read by their names, each like the next (relaid in i18n/core.ts and app/landing/words.ts)
  for (const [g, { fields }] of groups) if (!TEXTS.includes(g)) for (const f of Object.keys(fields)) {
    // the lines of the tour's stops are made from its list and read by their ids: `stay.${id}`
    const own = g === 'walks' ? /^(stay|voice|words)\./.exec(f) : null
    const read = own ? all.includes(`setting('walks', \`${own[0]}\${id}\``) : new RegExp(`\\b(setting\\(|settingIn\\(\\w+, )'${g}', '${f}'`).test(all)
    assert.ok(read, `nothing reads ${g}.${f}`)
  }
  for (const k of [...Object.keys(REACH), ...ONLY]) assert.ok(LINES.has(k), k)
})

it('is the museum as it was made when nothing is set', () => {
  assert.equal(touched(), false)
  for (const [g, { fields }] of groups) for (const [f, x] of Object.entries(fields)) {
    // the walk does not carry the lines of the film twice: without a text of the curators it has none
    if (`${g}.${f}` === 'walks.filmLines') assert.deepEqual(setting('walks', 'filmLines'), {})
    else if (!TEXTS.includes(g)) assert.equal(setting(g, f as never), x.built)
    assert.equal(wrong(x as never, x.built), null, `${g}.${f}: what was made is not allowed`)
  }
  // the very same objects and texts, not equal ones
  for (const h of ['day', 'gold', 'night'] as const) assert.equal(tuned(HOURS[h], h), HOURS[h])
  const level = { dpr: 2, mirror: 0.75 }; assert.equal(ofGrade(level, 'high'), level)
  assert.equal(graded('x;o=vec4(c*uFade,1.);', 'high'), 'x;o=vec4(c*uFade,1.);')
  assert.deepEqual(ownLight({}), {})
})

it('takes only what it can use, one value for each line', () => {
  assert.equal(cleanRows(undefined), undefined)
  const none = [row('walking', { speed: 2 }), row('walking.speed', 9), row('walking.run', '2'), row('walking.eyes', NaN), row('walking.click', 0), row('nothing.a', 1), row('toString', 1), row('rooms.light', null), row('walking.speed', 2, 'room:hall'), row('sky.hours', ['day', 'day'])]
  assert.equal(cleanRows(none), undefined)
  const good = [row('walking.speed', 2), row('walking.speed', 1.5, 'exhibition:e'), row('rooms.lamps', 0, 'work:sculptures/a;hour:night'), row('sky.hours', ['night', 'day']), row('quality.mirrors', false, 'museum;quality:medium')]
  assert.deepEqual(cleanRows([...none, ...good]), good)
})

it('finds the nearest value as Sutradhar does', async () => {
  const { nearest, nearness } = await import('../../src/stone/sutradhar/reach')
  const cases = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'reach.cases.json'), 'utf8')) as { at: object; nearness: [string, number][]; nearest: { why: string; rows: [string, string, unknown][]; gives: unknown }[] }
  for (const [scope, n] of cases.nearness) assert.equal(nearness(scope, cases.at), n, scope)
  for (const c of cases.nearest) assert.deepEqual(nearest(c.rows.map(([scope, key, json]) => ({ scope, key, json })), 'k', cases.at)?.json ?? null, c.gives, c.why)
})

it('lights one room and leaves the next as it was', () => {
  hold([row('rooms.light', 0.5, 'room:hall'), row('rooms.decorLamps', 2, 'room:hall;hour:night'), row('rooms.lamps', 0, 'work:sculptures/a'), row('rooms.haze', 3, 'room:rim'), row('rooms.exposure', 1.5, 'room:hall')])
  stand({ room: 'nave', hour: 'day' })
  const V = (x: number) => ({ value: new THREE.Vector3(x, x, x) }), u = { uSunCol: V(4), uGoldCol: V(2), uSky: V(8), uLampCol: V(6), uTorch: { value: new THREE.Vector4() } }
  const of = () => ({ ...u, ...ownLight(u), uGlow: { value: new THREE.Vector4(0, 0, 0, 1) } }), hall = of(), nave = of(), work = { uniforms: of(), slot: { zone: 'hall' } }, pool = { u: of(), home: 'nave' }, l = new Lights()
  const run = (hour: 'day' | 'night', dt: number) => { stand({ hour }); l.begin(hour); const rooms = new Map([['hall', hall], ['nave', nave]]); hall.uGlow.value.w = nave.uGlow.value.w = 1; l.share(u, rooms, [work]); l.apply(u, (id) => id, rooms, [work], [pool], false, dt) }
  run('day', 0)
  const x = (h: Record<string, { value: unknown }>, n: string) => (h[n].value as THREE.Vector3).x
  assert.deepEqual([x(hall, 'uSky'), x(hall, 'uLampCol'), x(work.uniforms, 'uSunCol'), x(nave, 'uSky'), x(nave, 'uLampCol'), x(pool.u, 'uSky'), x(u, 'uSky')], [4, 3, 2, 8, 6, 8, 8])
  assert.deepEqual([hall.uGlow.value.w, nave.uGlow.value.w], [0.5, 1])
  run('night', 0.016); assert.ok(x(hall, 'uLampCol') > 3 && x(hall, 'uLampCol') < 3.3, 'the night’s lamps come on softly')
  run('night', 0); assert.equal(x(hall, 'uLampCol'), 6)
  assert.deepEqual([l.lamp('hall', 'a', 0).k, l.lamp('hall', 'b', 0).k, l.lamp('nave', 'c', 0).k], [0, 0.5, 1])
  assert.deepEqual(l.picture('hall', [1, 1, 1]), [1.5, 1.5, 1.5]); const w = [1, 1, 1]; assert.equal(l.picture('nave', w), w)
  assert.equal(new Lights().haze('rim', 0), 3); assert.equal(new Lights().haze('hall', 0), 1)
  assert.deepEqual(['hall', 'nave'].map(ownRoom), [true, false])
})

it('turns the row of lamps on the way in with its room, and what it gives to the works there', () => {
  hold([row('rooms.decorLamps', 0.5, 'room:cleft;hour:night'), row('rooms.light', 0.5, 'room:cleft')]); stand({ room: 'cleft', hour: 'night' })
  const V = () => ({ value: new THREE.Vector3(4, 4, 4) }), u = { uSunCol: V(), uGoldCol: V(), uSky: V(), uLampCol: V(), uTorch: { value: new THREE.Vector4() }, uWay: { value: 1 } }
  const of = (w: number) => ({ ...u, ...ownLight(u), uRow: { value: [new THREE.Vector4(0, 0, 0, w), noFlame()] } }), cleft = of(1), nave = of(0), l = new Lights(), rooms = new Map([['cleft', cleft], ['nave', nave]])
  l.begin('night'); l.share(u, rooms, []); l.apply(u, (id) => id, rooms, [], [], true, 0)
  assert.deepEqual([cleft.uRow.value[0].w, cleft.uRow.value[1].w, u.uWay.value], [0.25, 0, 0.25])
})

it('keeps a warmer light as bright as it was', () => {
  for (const k of [-1, -0.3, 0, 0.5, 1]) { const [r, g, b] = warmer(k); assert.ok(Math.abs(0.3 * r + 0.55 * g + 0.15 * b - 1) < 1e-9); assert.ok(k ? Math.sign(r - b) === Math.sign(k) : r === b) }
})

it('changes sun, evening and night each for itself', () => {
  hold([row('sky.night', 2), row('sky.sunset', 0), row('sky.sun', 0.5, 'museum;hour:day')])
  assert.deepEqual(tuned(HOURS.day, 'day').sun, HOURS.day.sun.map((v) => v / 2)); assert.deepEqual(tuned(HOURS.day, 'day').sky, HOURS.day.sky)
  assert.deepEqual(tuned(HOURS.night, 'night').sky, HOURS.night.sky.map((v) => v * 2))
  const g = tuned(HOURS.gold, 'gold').gold; assert.ok(Math.abs(g[0] - g[2]) < 1e-9)
  const dusk = lightAt(-5), k = tuned(dusk, 'night'); assert.ok(k.sky[0] > dusk.sky[0] && k.sky[0] < dusk.sky[0] * 2)
})

it('lets cloud come without rain, at the hour for which it is set', async () => {
  const S = await import('../../src/stone/engine/shaders'), sky = (await import('../../src/stone/engine/moon')).moon().fs, l = { w: [1, 0, 0], sun: [1, 1, 1], gold: [0, 0, 0], sky: [1, 1, 1], fog: [1, 1, 1, 0.1] }
  for (const fs of [sky, S.STONE_FS, S.WATER_FS]) assert.equal(overcast(fs), fs)
  assert.deepEqual(cloudUniform(), {}); assert.equal(tuned(l, 'day'), l)
  hold([row('sky.clouds', 0.6, 'museum;hour:gold')])
  assert.deepEqual(tuned(l, 'gold').fog, [1, 1, 1, 0.1, 0.6]); assert.deepEqual(tuned(l, 'day').fog, [1, 1, 1, 0.1, 0]); assert.ok('uCloud' in cloudUniform())
  // the whole sky by the cloud; of the stone only what it sees of the sky, for it stays dry
  assert.equal(overcast(sky), sky.replace('#define uRain uCloudy', '#define uRain uCloud')); assert.ok(sky.indexOf('#define uRain uCloudy') < sky.indexOf('uniform float uRain;')); const stone = overcast(S.STONE_FS); assert.equal(stone.match(/uRain/g)!.length, S.STONE_FS.match(/uRain/g)!.length - 4); assert.ok(stone.includes('uCloud*.94')); assert.equal(overcast('void main(){}'), 'void main(){}')
})
it('finds the cloud’s place in every program that sees the sky, and says so loudly when it is gone', async () => {
  const S = await import('../../src/stone/engine/shaders'), { moon } = await import('../../src/stone/engine/moon'), all = Object.entries({ ...S, moon: moon().fs, traced: S.HEAD + S.LIGHT }).filter((e): e is [string, string] => typeof e[1] === 'string' && /_FS$|^moon$|^traced$/.test(e[0]))
  hold([row('sky.clouds', 0.6)]); let seen = 0
  for (const [name, fs] of all) {
    const out = overcast(fs); if (!fs.includes('vec3 skyAt(')) { assert.equal(out, fs, name); continue }
    seen++; assert.ok(!out.includes('uCloudy'), name); assert.ok(out.includes('uniform float uCloud;') || out.includes('#define uRain uCloud\n'), name)
    assert.throws(() => overcast(fs.replace('*(1.-.72*uRain*uW.z);}', ';}')), /the sky has changed/, name)
  }
  assert.ok(seen >= 6, `${seen} programs`)
})
it('puts contrast and the moon’s phase into the programs only when they are set', async () => {
  const made = await import('../../src/stone/engine/moon'), plain = made.moon().fs
  hold([row('sky.moonPhase', 'tonight'), row('quality.grade', 1.1)])
  assert.notEqual(made.moon().fs, plain); assert.match(graded('o=vec4(c*uFade,1.);', 'high'), /1\.1000/)
  assert.throws(() => shaded('nothing', 1)); hold(undefined); assert.equal(made.moon().fs, plain)
  // full on 3 January 2026, new on 18 January 2026
  assert.ok(Math.abs(phaseAt(new Date('2026-01-03T10:00Z')) - Math.PI) < 0.3); const n = phaseAt(new Date('2026-01-18T20:00Z')); assert.ok(n < 0.3 || n > 2 * Math.PI - 0.3)
})

it('asks again only when the visitor comes to another place, and only when something is set', () => {
  const t = settingsTurn(); stand({ room: 'a' }); assert.equal(settingsTurn(), t)
  hold([row('rooms.echo', 0.5, 'room:b')]); const b = settingsTurn(); stand({ room: 'a' }); assert.equal(settingsTurn(), b); stand({ room: 'b' }); assert.notEqual(settingsTurn(), b); assert.equal(setting('rooms', 'echo'), 0.5)
})

it('takes a text without a language for the English one, and the notice for everybody', () => {
  hold([row('works.title', 'New', 'work:sculptures/a'), row('works.title', 'नया', 'work:sculptures/a;lang:hi'), row('words.bar.works', 'Things'), row('home.news', 'Closed'), row('walks.firstName', 'Short walk')])
  const a = { work: { type: 'sculptures', id: 'a' } }, title = (lang: string) => setting('works', 'title', { ...a, lang })
  assert.deepEqual([title('en'), title('hi'), title('ta')], ['New', 'नया', ''])
  assert.deepEqual(['en', 'ta'].map((lang) => settingIn(held(), 'words', 'bar.works', { lang })), ['Things', ''])
  assert.deepEqual([setting('home', 'news', { lang: 'ta' }), setting('walks', 'firstName', { lang: 'ta' })], ['Closed', 'Short walk'])
})
