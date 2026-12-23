/**
 * Which database and bucket this museum may open. Online it shares one Postgres database and one bucket with the two older
 * museums: its rows carry site='stone' and its files go under stone/. Their settings are easy to copy into this project by
 * accident (.env.local, a shell variable), so remote storage is refused, loudly, unless it is named here on purpose.
 * The default is SQLite and a folder, both in .data/.
 */
import 'server-only'
import { SITE } from '../site'

export type Env = Record<string, string | undefined>

/** user@host/name of a Postgres address, without the password. A switch that only said "allow" would
 *  pass any address. Several may be listed with commas: a pooled and a direct address of one database differ. */
export function databaseName(url: string): string {
  try { const u = new URL(url); return u.host ? `${decodeURIComponent(u.username)}@${u.host}${u.pathname}` : '' } catch { return '' }
}

/** Why this configuration may not be used, or null. Pure, so it is unit-tested. */
export function isolationProblem(what: 'database' | 'media', target: string, prefix: string, env: Env, site: string = SITE.id): string | null {
  if (site !== 'stone') return `src/site.ts says this build is "${site}", not "stone"`
  if (env.USE_REMOTE) return 'USE_REMOTE is set. This museum never uses the shared production settings'
  if (!target) return null
  const flag = what === 'database' ? 'STONE_REMOTE_DB' : 'STONE_REMOTE_MEDIA'
  const name = what === 'database' ? databaseName(target) : target
  if (!env[flag]) return `${what === 'database' ? 'DATABASE_URL' : 'S3_BUCKET'} is set, but ${flag} is not. It may belong to another museum`
  if (!name || !env[flag].split(',').some((x) => x.trim() === name)) return `${flag} must name this museum's own ${what === 'database' ? 'database, as user@host/name' : 'bucket'}, and it names a different one`
  if (what === 'media' && !/^\/?stone[/-]/.test(`${prefix}/`)) return 'S3_PREFIX must start with "stone/", so files never land among another museum’s'
  return null
}

export function checkIsolation(what: 'database' | 'media', target: string, prefix = '') {
  const why = isolationProblem(what, target, prefix, process.env)
  if (why) throw new Error(`[stone] refusing to open the ${what}: ${why}.`)
}
