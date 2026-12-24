/** All the words that are kept apart from en.ts, because only some pages need them. For the tools, the tests and the server; a component takes only the part it shows. */
import { games } from './games'
import { house } from './house'
import { making } from './making'
import { market } from './market'
import { pages } from './pages'

export const PARTS = { house, games, making, market, pages } as const
export type MoreKey = { [P in keyof typeof PARTS]: keyof (typeof PARTS)[P] }[keyof typeof PARTS]
export const more: Record<MoreKey, string> = { ...house, ...games, ...making, ...market, ...pages }
