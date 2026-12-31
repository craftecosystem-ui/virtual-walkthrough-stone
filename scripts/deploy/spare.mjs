/**
 * The sculptures' second home: their small copies for the distance (*.far.glb, 33 MB together) and the two lists about all of them lie in the site itself as well, under a path of their own. Where the CDN does not answer
 * every work stands all the same, only less fine from near by (src/stone/engine/home.ts). The path holds the release, so what lies there never changes.
 */
import fs from 'node:fs'
import path from 'node:path'

export const SPARED = /^[\w-]+\.far\.glb$|^(full|steps)\.json$/
/** Copies them out of `from` before the rest is left out of the deployment, and gives back their address in the site. */
export function spare(release, from = 'public/pieces', site = 'public') {
  const all = path.join(site, 'spare'), to = path.join(all, release), files = fs.readdirSync(from).filter((f) => SPARED.test(f)); if (!files.some((f) => f.endsWith('.glb'))) throw new Error(`no small copies in ${from}`)
  fs.rmSync(all, { recursive: true, force: true }); fs.mkdirSync(to, { recursive: true }); for (const f of files) fs.copyFileSync(path.join(from, f), path.join(to, f))
  return { at: `/spare/${release}`, files: files.length, bytes: files.reduce((n, f) => n + fs.statSync(path.join(to, f)).size, 0) }
}
