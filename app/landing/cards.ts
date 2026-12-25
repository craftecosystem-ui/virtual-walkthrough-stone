/** What the home page shows and in what order: its rooms and its features, group by group. The words are in words.ts, the pictures come from docs/tools/landing-shots.ts. */
import type { ZoneId } from '../../src/stone/world/plan'
import type { FeatureId } from './words'

/** Rooms, in the order one meets them. A star stands before those shown two columns wide; every group fills its rows. */
export const ROOM_GROUPS: readonly (readonly (ZoneId | `*${ZoneId}`)[])[] = [
  ['*cleft', '*court', 'ring', 'upper', 'sanctum', 'rim'],
  ['*hall', 'nave', 'marble', '*workshop', '*bazaar'],
  ['*stepwell', '*star', '*frieze', 'cells', 'ante'],
  ['*colossus', 'dawn', 'moon', '*quarry', '*lotus'],
]
type Say = 'evening' | 'night' | 'morning' | 'moon'
export interface Card { id: FeatureId; image: string; /** a second picture, on the other side of a slanting line */ pair?: { image: string; labels: [Say, Say] }; large?: boolean; link?: { href: string; say: 'startFilm' | 'takeTour' } }
export const FEATURE_GROUPS: readonly (readonly Card[])[] = [
  [
    { id: 'lookout', image: 'f-lookout' }, { id: 'stairs', image: 'f-stairs' }, { id: 'dive', image: 'f-dive' },
    { id: 'floors', image: 'f-floor-dawn', pair: { image: 'f-floor-moon', labels: ['morning', 'moon'] } }, { id: 'sledge', image: 'f-sledge' }, { id: 'pattern', image: 'f-pattern' },
    { id: 'inlay', image: 'f-inlay' }, { id: 'window', image: 'f-window' }, { id: 'beam', image: 'f-beam' },
  ],
  [
    { id: 'film', image: 'f-film', large: true, link: { href: '/gallery?autostart&tour', say: 'startFilm' } }, { id: 'guide', image: 'f-guide', large: true, link: { href: '/gallery?autostart&guided', say: 'takeTour' } },
    { id: 'aloft', image: 'f-aloft' }, { id: 'body', image: 'f-swim' }, { id: 'headset', image: 'f-headset' },
  ],
  [
    { id: 'new', image: 'f-new', large: true }, { id: 'piece', image: 'f-piece', large: true }, { id: 'closer', image: 'f-closer' }, { id: 'making', image: 'f-making' }, { id: 'game', image: 'f-game' },
    { id: 'trail', image: 'f-trail' }, { id: 'india', image: 'f-india' }, { id: 'passport', image: 'f-passport' },
  ],
  [
    { id: 'light', image: 'hero-gold', pair: { image: 'hero-night', labels: ['evening', 'night'] }, large: true }, { id: 'rain', image: 'f-rain', large: true }, { id: 'weather', image: 'f-storm', large: true }, { id: 'moonlight', image: 'f-moon', large: true }, { id: 'lamp', image: 'f-lamp' }, { id: 'views', image: 'f-views' }, { id: 'photo', image: 'f-photo' },
  ],
]
/** Until a picture has been taken in the new museum, the nearest one there is stands in its place. */
export const UNTIL: Record<string, string> = { 'f-lookout': 'rim', 'f-stairs': 'stepwell', 'f-dive': 'f-swim', 'f-window': 'nave', 'f-beam': 'star', 'f-pattern': 'workshop', 'f-inlay': 'marble', 'f-new': 'f-piece', 'f-headset': 'court', 'f-storm': 'f-rain', 'f-moon': 'hero-night', upper: 'court', ante: 'star' }
