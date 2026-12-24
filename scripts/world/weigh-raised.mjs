/**
 * Triangles of every room as it is laid: with the carving raised, and with the sheets left out, so that one sees what the carving costs, and at once
 * whether a machine laid flat stone: then both columns are the same.
 *   npx tsx scripts/world/weigh-raised.mjs
 */
import { execFileSync } from 'node:child_process'
if (process.argv[2]) {
  if (process.argv[2] === 'bare') globalThis.BARE_STONE = true
  const { stones } = await import('./stones.mjs'), Z = await stones(); console.log('\nROOMS' + JSON.stringify(Object.fromEntries(Object.entries(Z).filter(([, c]) => Array.isArray(c?.i)).map(([k, c]) => [k, c.i.length / 3]))))
} else {
  const lay = (how) => JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', import.meta.filename, how], { encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'inherit'] }).split('\nROOMS')[1]), bare = lay('bare'), raised = lay('raised'), sum = (o) => Object.values(o).reduce((n, v) => n + v, 0)
  console.table(Object.keys(raised).map((room) => ({ room, bare: bare[room], raised: raised[room], more: `${(((raised[room] - bare[room]) / bare[room]) * 100).toFixed(1)} %` }))); console.log('all', sum(bare), sum(raised)); if (sum(bare) === sum(raised)) { console.log('WRONG: the carving is not raised'); process.exit(1) }
}
