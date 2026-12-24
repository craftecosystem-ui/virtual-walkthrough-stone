import { Fragment, type ReactNode } from 'react'
/** A sentence with links or other pieces of page in its blanks. The sentence stays whole for the translator: `rich(p('credits.games.text'), { earth: <a …>Natural Earth</a> })`. */
export const rich = (sentence: string, parts: Record<string, ReactNode>): ReactNode => sentence.split(/(\{\w+\})/).map((s, i) => { const k = /^\{(\w+)\}$/.exec(s)?.[1]; return <Fragment key={i}>{k && k in parts ? parts[k] : s}</Fragment> })
