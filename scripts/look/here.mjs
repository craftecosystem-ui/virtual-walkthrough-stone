/**
 * The pictures and the frame times on a computer with a graphics chip of its own, in one command each. docs/RUNBOOK.md says how.
 *   npx tsx scripts/look/here.mjs light <run>            the finished stone and light of that run of light.yml into public/world (needs `gh auth login` once)
 *   npx tsx scripts/look/here.mjs pictures [tier]        every room by day, gold and night, into scripts/out/here/pictures
 *   npx tsx scripts/look/here.mjs table [tier] [turns]   this museum beside the one that is live, turn by turn, into scripts/out/here/table
 *   npx tsx scripts/look/here.mjs dark [tier]            every face that light forgot, in three parts one after another, into scripts/out/here/dark
 *   npx tsx scripts/look/here.mjs opens [tier]           the built site, every room, on low, medium and high or only one of them, into scripts/out/here/opens
 *   npx tsx scripts/look/here.mjs apart [tier] [room:degrees,…] [turns]   what a picture's time goes into, thing by thing and then part by part of the stone's shader, into scripts/out/here/apart
 *   npx tsx scripts/look/here.mjs lost [tier] [views]    whether what is left out of the picture could be seen: anywhere, by the doorways, and by the doorways on a very wide screen, into scripts/out/here/lost
 *   npx tsx scripts/look/here.mjs rules [tier] [rooms] [turns]   what each rule for leaving rooms out saves, and what it loses, against everything in the lens, into scripts/out/here/rules
 *   npx tsx scripts/look/here.mjs sees                    which rooms can be seen from where, from the stone itself, beside the plan's list, into scripts/out/here/sees
 * CHIP=RTX or CHIP=Radeon must be given: it stops when Chrome draws with another chip. Which one Chrome gets is chosen outside; no setting of the computer is changed here.
 */
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { CHROME, open, ROOT } from './browser.mjs'
const [what, a, b] = process.argv.slice(2), chip = process.env.CHIP, run = (dir, ...args) => execFileSync(process.execPath, [path.join(ROOT, 'node_modules/tsx/dist/cli.mjs'), ...args], { cwd: dir, stdio: 'inherit', env: { ...process.env, LOAD_MS: '900000' } }), git = (...args) => execFileSync('git', args, { cwd: ROOT, stdio: 'inherit' }), out = path.join(ROOT, 'scripts/out/here', what ?? '')
async function chipIs() {
  if (!chip) throw new Error('say which chip is meant to draw: CHIP=RTX or CHIP=Radeon')
  const { page, close } = await open('none'), name = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'none' }); await close()
  console.log('Chrome draws with', name); if (!name.toLowerCase().includes(chip.toLowerCase())) throw new Error(`not with ${chip}: let Chrome draw with that chip, then again`)
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'chip.txt'), name)
}
if (what === 'light') {
  const into = path.join(ROOT, 'scripts/out/here', `world-${a}`), world = path.join(ROOT, 'public/world'); fs.rmSync(into, { recursive: true, force: true }); execFileSync('gh', ['run', 'download', a, '-n', 'world-7', '-D', into], { cwd: ROOT, stdio: 'inherit' })
  const old = JSON.parse(fs.readFileSync(path.join(world, 'manifest.json'), 'utf8')); for (const f of [...Object.values(old.chunks).map((c) => c.file), ...Object.values(old.rooms ?? {}).flatMap((r) => r.files.map((f) => f.file))]) fs.rmSync(path.join(world, f), { force: true })
  fs.cpSync(into, world, { recursive: true }); console.log(`the light of run ${a} is in public/world`)
} else if (what === 'pictures') { await chipIs(); run(ROOT, 'scripts/look/eyes.mjs', out, a ?? 'high'); console.log('pictures in', out) }
else if (what === 'dark') {
  await chipIs(); let bad = 0; for (const k of [1, 2, 3]) { const t = Date.now(); fs.rmSync(path.join(out, `dark-${k}.json`), { force: true }); try { run(ROOT, 'scripts/look/dark.mjs', out, a ?? 'medium', '1.6', `${k}/3`) } catch { /* it ends so when it finds something, too */ }
    const f = path.join(out, `dark-${k}.json`), n = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).length : -1; if (n) bad++; console.log(`part ${k} of 3: ${n < 0 ? 'DID NOT COME TO ITS END' : `came to its end, ${n} black patches`}, ${((Date.now() - t) / 60000).toFixed(1)} min`) }
  process.exitCode = bad ? 1 : 0
} else if (what === 'opens') {
  if (!fs.existsSync(path.join(ROOT, 'scripts/look/opens.mjs'))) throw new Error('this commit has no scripts/look/opens.mjs: it came with the joined work'); await chipIs()
  const next = path.join(ROOT, 'node_modules/next/dist/bin/next'), port = 3107, site = `http://localhost:${port}`; execFileSync(process.execPath, [next, 'build'], { cwd: ROOT, stdio: 'inherit' })
  const srv = spawn(process.execPath, [next, 'start', '-p', String(port)], { cwd: ROOT, stdio: 'ignore' }), bad = []; try {
    for (let i = 0; ; i++) { if (srv.exitCode !== null || i > 120) throw new Error('the site does not start'); if (await fetch(site).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 500)) }
    for (const tier of a ? [a] : ['low', 'medium', 'high']) try { run(ROOT, 'scripts/look/opens.mjs', site, out, tier) } catch { bad.push(tier) }
  } finally { srv.kill() } console.log(bad.length ? `WRONG on ${bad.join(', ')}` : 'all well'); process.exitCode = bad.length ? 1 : 0
} else if (what === 'table') {
  await chipIs(); const live = path.join(ROOT, '..', 'stone-live'), tier = a ?? 'low'; if (!fs.existsSync(live)) { git('fetch', 'origin', 'main'); git('worktree', 'add', '--detach', live, 'origin/main'); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(live, 'node_modules'), 'junction') }
  fs.copyFileSync(path.join(ROOT, 'scripts/look/versus.mjs'), path.join(live, 'scripts/look/versus.mjs')); for (const f of fs.readdirSync(out)) if (f.endsWith('.json')) fs.rmSync(path.join(out, f))
  for (let k = 0; k < Number(b ?? 3); k++) for (const w of k % 2 ? ['now', 'live'] : ['live', 'now']) run(w === 'live' ? live : ROOT, 'scripts/look/versus.mjs', path.join(out, `${w}-${tier}-${k + 1}.json`), tier)
  fs.writeFileSync(path.join(out, 'table.txt'), execFileSync(process.execPath, [path.join(ROOT, 'node_modules/tsx/dist/cli.mjs'), 'scripts/look/versus.mjs', '--turns', out], { cwd: ROOT })); console.log(fs.readFileSync(path.join(out, 'table.txt'), 'utf8'))
} else if (what === 'apart') {
  await chipIs(); const views = b ?? 'marble:0,court:0,hall:180,bazaar:0,stepwell:0', turns = process.argv[5] ?? '5', tier = a ?? 'low'
  // one place at a time, so that what is done can be read while the rest runs
  for (const v of views.split(',')) { const [room] = v.split(':'); run(ROOT, 'scripts/look/layers.mjs', path.join(out, `layers-${tier}-${room}.json`), tier, '9b1ebd7', v, turns); run(ROOT, 'scripts/look/shade.mjs', path.join(out, `shade-${tier}-${room}.json`), tier, room, turns) }
} else if (what === 'lost') {
  await chipIs(); let bad = 0; for (const [name, env] of Object.entries({ screen: {}, again: {}, wide: { SHAPE: '2520x810' } })) { Object.assign(process.env, { SHAPE: '' }, env); try { run(ROOT, 'scripts/look/unseen.mjs', path.join(out, name), a ?? 'low', b ?? '400') } catch { bad++ } } process.exitCode = bad ? 1 : 0
} else if (what === 'rules') { await chipIs(); run(ROOT, 'scripts/look/rules.mjs', path.join(out, `rules-${a ?? 'low'}.json`), a ?? 'low', b ?? 'marble,court,hall,stepwell,moon,dawn', process.argv[5] ?? '3')
} else if (what === 'sees') { await chipIs(); fs.rmSync(path.join(out, 'sees.json'), { force: true }); run(ROOT, 'scripts/look/sees.mjs', path.join(out, 'sees.json')); fs.copyFileSync(path.join(ROOT, 'public/world/manifest.json'), path.join(out, 'manifest.json')); run(ROOT, 'scripts/look/sees.mjs', '--table', out, out) // the world itself stays as it is
} else throw new Error('light, pictures, dark, opens, table, apart, lost, rules or sees')
