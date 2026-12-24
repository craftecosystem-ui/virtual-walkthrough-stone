/**
 * The pictures and the frame times on a computer with a graphics chip of its own, in one command each. docs/RUNBOOK.md says how.
 *   npx tsx scripts/look/here.mjs light <run>            the finished stone and light of that run of light.yml into public/world (needs `gh auth login` once)
 *   npx tsx scripts/look/here.mjs pictures [tier]        every room by day, gold and night, into scripts/out/here/pictures
 *   npx tsx scripts/look/here.mjs table [tier] [turns]   this museum beside the one that is live, turn by turn, into scripts/out/here/table
 * CHIP=Radeon: refuses to go on when Chrome draws with another chip; on Windows it first asks for the sparing one, and for the strong one with CHIP=RTX.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { CHROME, open, ROOT } from './browser.mjs'
const [what, a, b] = process.argv.slice(2), chip = process.env.CHIP, run = (dir, ...args) => execFileSync(process.execPath, [path.join(ROOT, 'node_modules/tsx/dist/cli.mjs'), ...args], { cwd: dir, stdio: 'inherit', env: { ...process.env, LOAD_MS: '900000' } }), git = (...args) => execFileSync('git', args, { cwd: ROOT, stdio: 'inherit' }), out = path.join(ROOT, 'scripts/out/here', what ?? '')
async function chipIs() {
  // Windows keeps for each program which chip it is to use: 1 the sparing one, 2 the strong one
  if (chip && process.platform === 'win32') execFileSync('reg', ['add', 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences', '/v', path.normalize(CHROME), '/t', 'REG_SZ', '/d', `GpuPreference=${/radeon|intel|uhd|iris/i.test(chip) ? 1 : 2};`, '/f'], { stdio: 'ignore' })
  const { page, close } = await open('none'), name = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'none' }); await close()
  console.log('Chrome draws with', name); if (chip && !name.toLowerCase().includes(chip.toLowerCase())) throw new Error(`not with ${chip}: in Windows, Settings, System, Display, Graphics, give Google Chrome the other chip; then again`)
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'chip.txt'), name)
}
if (what === 'light') {
  const into = path.join(ROOT, 'scripts/out/here', `world-${a}`), world = path.join(ROOT, 'public/world'); fs.rmSync(into, { recursive: true, force: true }); execFileSync('gh', ['run', 'download', a, '-n', 'world-7', '-D', into], { cwd: ROOT, stdio: 'inherit' })
  const old = JSON.parse(fs.readFileSync(path.join(world, 'manifest.json'), 'utf8')); for (const f of [...Object.values(old.chunks).map((c) => c.file), ...Object.values(old.rooms ?? {}).flatMap((r) => r.files.map((f) => f.file))]) fs.rmSync(path.join(world, f), { force: true })
  fs.cpSync(into, world, { recursive: true }); console.log(`the light of run ${a} is in public/world`)
} else if (what === 'pictures') { await chipIs(); run(ROOT, 'scripts/look/eyes.mjs', out, a ?? 'high'); console.log('pictures in', out) }
else if (what === 'table') {
  await chipIs(); const live = path.join(ROOT, '..', 'stone-live'), tier = a ?? 'low'; if (!fs.existsSync(live)) { git('fetch', 'origin', 'main'); git('worktree', 'add', '--detach', live, 'origin/main'); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(live, 'node_modules'), 'junction') }
  fs.copyFileSync(path.join(ROOT, 'scripts/look/versus.mjs'), path.join(live, 'scripts/look/versus.mjs')); for (const f of fs.readdirSync(out)) if (f.endsWith('.json')) fs.rmSync(path.join(out, f))
  for (let k = 0; k < Number(b ?? 3); k++) for (const w of k % 2 ? ['now', 'live'] : ['live', 'now']) run(w === 'live' ? live : ROOT, 'scripts/look/versus.mjs', path.join(out, `${w}-${tier}-${k + 1}.json`), tier)
  fs.writeFileSync(path.join(out, 'table.txt'), execFileSync(process.execPath, [path.join(ROOT, 'node_modules/tsx/dist/cli.mjs'), 'scripts/look/versus.mjs', '--turns', out], { cwd: ROOT })); console.log(fs.readFileSync(path.join(out, 'table.txt'), 'utf8'))
} else throw new Error('light, pictures or table')
