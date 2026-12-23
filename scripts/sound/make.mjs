/**
 * Records the museum's sounds with ElevenLabs -> public/sound/*.mp3 and index.json. The museum uses whatever is there and makes
 * the rest itself (src/stone/sound/synth.ts), so this can be run for one sound at a time.
 *   node --env-file=.env.local scripts/sound/make.mjs --list             what would be recorded, and the credits it takes
 *   node --env-file=.env.local scripts/sound/make.mjs [name,name] [--again]
 * Needs ELEVENLABS_API_KEY in the environment: a key of this museum's own, allowed from this machine's address. The key is never
 * printed or stored. Long takes of single events (steps, splashes) are cut into separate ones in the browser (recorded.ts).
 */
import fs from 'node:fs'
import path from 'node:path'
const DRY = 'Extremely close, dry field recording, no music, no voices, no reverb, no background noise. ', AIR = 'Natural field recording, continuous and even, no music, no voices, no birds. '
/** name: [kind, seconds, words, how closely to follow them]. `cut`: many single events; `loop`: goes round without a seam; `one`: a single sound. */
export const SHOTS = {
  'step-stone': ['cut', 11, DRY + 'Slow single footsteps of a leather-soled shoe on a smooth sandstone floor, one second of silence between each step, soft heel then sole.', 0.6],
  'step-marble': ['cut', 11, DRY + 'Slow single footsteps of a leather-soled shoe on polished marble, one second of silence between each step, crisp light heel.', 0.6],
  'step-grit': ['cut', 11, 'Foley studio recording, loud and close: one single footstep crunching on sandy stone, then a full second of total silence, then another single footstep, seven times. Short crisp crunches. No music, no ambience.', 0.8],
  'step-earth': ['cut', 11, DRY + 'Slow single footsteps on dry compact desert earth with small pebbles, one second of silence between each step.', 0.6],
  'step-wet': ['cut', 11, DRY + 'Slow single bare wet footsteps on stone, soft slap and a little water, one second of silence between each step.', 0.6],
  'wade': ['cut', 11, DRY + 'A person wading slowly through knee-deep water, single separate strides with a pause between each.', 0.6],
  'stroke': ['cut', 11, 'Foley studio recording, loud and close: one arm pulls once through water in a tank, a short soft swoosh with a few bubbles, then a full second of total silence, then again, five times. No music, no ambience.', 0.8],
  'splash-small': ['cut', 8, DRY + 'Small separate splashes of a hand entering calm water, one second of silence between each.', 0.6],
  'splash-mid': ['cut', 9, DRY + 'A person jumping into a stone pool from the edge, full splash and falling drops, then silence, then again.', 0.6],
  'splash-big': ['cut', 9, DRY + 'A person falling from a height into deep water, huge heavy splash with deep thump and a long shower of falling drops, then silence, then once more.', 0.6],
  'climb': ['cut', 8, 'Foley studio recording, loud and close: rough cloth and hands scrape once over a stone ledge, one short effort, then a full second of total silence, then again, four times. No voice, no music.', 0.8],
  'land': ['cut', 7, DRY + 'Someone jumping down and landing with both feet on a stone floor, short heavy thud, separate, with pauses.', 0.6],
  'under': ['loop', 14, 'Underwater ambience recorded with a hydrophone in a deep stone pool, low muffled rumble of a distant waterfall, occasional soft bubbles, no music.', 0.5],
  'deep': ['loop', 18, 'Steady constant low rumble of a huge waterfall at a distance, unchanging level from beginning to end, deep continuous brown noise of falling water. No swells, no music, no thunder.', 0.7],
  'body': ['loop', 16, AIR + 'Large waterfall falling thirty metres onto rock, full broadband roar, from fifteen metres.', 0.5],
  'spray': ['loop', 10, AIR + 'Fine spray and mist of a waterfall hissing over wet rock, airy, close.', 0.5],
  'plunge': ['loop', 16, AIR + 'Waterfall plunging into a deep pool, churning water and foam, close.', 0.5],
  'thread': ['loop', 12, AIR + 'A single thin stream of water falling from high up into a shallow stone basin, close.', 0.5],
  'lap': ['loop', 14, 'Steady continuous gentle trickle and lapping of water against the stone edge of a garden pool, loud and close, constant from beginning to end. No silence, no music, no birds.', 0.7],
  'flame': ['loop', 12, 'Loud close recording of a torch flame, constant soft fluttering roar with small crackles, unchanging from beginning to end. No silence, no music.', 0.7],
  'wind': ['loop', 16, AIR + 'Dry desert wind moving through a narrow sandstone canyon, slow gusts, hollow, low.', 0.5],
  'crickets': ['loop', 12, 'Field recording of crickets on a warm night in a rocky place, sparse, natural, no music, no voices.', 0.5],
  'rain': ['loop', 16, AIR + 'Steady moderate rain falling on open stone paving and stone roofs of a large courtyard, single drops audible close by, no thunder, no wind.', 0.5],
  'chisel': ['cut', 10, DRY + 'Single strikes of a steel chisel hit by a wooden mallet carving sandstone, small chips falling, a pause between each strike.', 0.6],
  'birds': ['loop', 20, 'Natural field recording inside a tall open stone courtyard in India at morning: a few pigeons cooing and distant parakeets, sparse, gentle, natural echo, no people, no music.', 0.5],
  'wings': ['cut', 9, DRY + 'A pigeon taking off suddenly, quick clapping wing beats fading away, then silence, then another pigeon.', 0.6],
  'bell': ['one', 7, 'A single strike of a medium bronze Indian temple bell in a large stone hall, warm, long pure decay to silence, no music, no voices.', 0.6],
  'find': ['one', 3, 'A single soft bright strike of a small brass singing bowl, close, clean, gentle decay, no music.', 0.6],
  'stone-door': ['one', 4, DRY + 'A heavy carved stone slab sliding a little on stone and settling with a deep soft thud.', 0.5],
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const OUT = path.resolve(import.meta.dirname, '../../public/sound'), args = process.argv.slice(2), again = args.includes('--again'), only = args.find((a) => !a.startsWith('--'))?.split(','), idx = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'))
  const want = Object.entries(SHOTS).filter(([n]) => (!only || only.includes(n)) && (again || !idx[n])), cost = want.reduce((a, [, s]) => a + s[1] * 40, 0)
  console.log(`${want.length} sounds, about ${cost} credits`); if (args.includes('--list')) { for (const [n, s] of want) console.log(n.padEnd(14), s[0].padEnd(5), String(s[1]).padStart(3) + ' s ', s[2]); process.exit() }
  const key = process.env.ELEVENLABS_API_KEY; if (!key) throw new Error('ELEVENLABS_API_KEY is not set')
  const api = (p, o = {}) => fetch('https://api.elevenlabs.io/v1/' + p, { ...o, headers: { 'xi-api-key': key, 'content-type': 'application/json' } }), why = async (r) => { const j = await r.json().catch(() => ({})); return `${r.status} ${j.detail?.message ?? j.detail?.status ?? ''}` }
  const sub = await api('user/subscription'); if (sub.ok) { const s = await sub.json(), left = s.character_limit - s.character_count; console.log(`plan ${s.tier}, ${left} credits left`); if (s.tier === 'free') throw new Error('The free plan does not allow commercial use'); if (left < cost) throw new Error('Not enough credits for this list') } else if (sub.status === 403) throw new Error(await why(sub))
  const todo = [...want], one = async () => { for (let q; (q = todo.shift()); ) { const [n, [kind, s, text, near]] = q, r = await api('sound-generation?output_format=mp3_44100_128', { method: 'POST', body: JSON.stringify({ text, duration_seconds: s, prompt_influence: near, loop: kind === 'loop', model_id: 'eleven_text_to_sound_v2' }) })
    if (!r.ok) { console.log(n, 'refused:', await why(r)); process.exitCode = 1; continue } const b = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(path.join(OUT, n + '.mp3'), b); idx[n] = { kind, v: Date.now().toString(36) }; fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(idx, null, 1) + '\n'); console.log(n, (b.length / 1024).toFixed(0) + ' KB') } }
  await Promise.all([one(), one(), one()])
}
