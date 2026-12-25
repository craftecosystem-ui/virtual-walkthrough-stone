import type { Metadata } from 'next'
import { pages } from '../../src/stone/i18n/more/pages'
import { alternates, spoken, titled, type Search } from '../../src/stone/i18n/page'
import { Foot, Head } from '../Frame'

type Props = { searchParams: Search }
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> { const { w, rows } = await spoken(searchParams), p = w.part(pages); return { title: titled(w, p('privacy.title')), description: p('privacy.about'), alternates: alternates('/privacy', rows) } }

/** Says only what the code does. If src/server or src/stone/visits.ts changes what is stored, change the words of this page with it (privacy.* in src/stone/i18n/more/pages.ts). */
const PARTS = ['device', 'visit', 'others', 'account', 'bazaar', 'paying', 'who'] as const
export default async function PrivacyPage({ searchParams }: Props) {
  const s = await spoken(searchParams), { w } = s, p = w.part(pages), head = (k: (typeof PARTS)[number]) => (k === 'others' ? w.t('live.title') : k === 'bazaar' ? w.room('bazaar').name : p(`privacy.${k}`))
  return (
    <div className="pg st-tongue" lang={p.lang} dir={w.dir}>
      <Head s={s} />
      <main id="main" className="pg-doc">
        <header><h1>{p('privacy.title')}</h1><p className="pg-lead">{p('privacy.lead')}</p></header>
        {PARTS.map((k) => <section key={k} aria-labelledby={`p-${k}`}><h2 id={`p-${k}`}>{head(k)}</h2><p>{p(`privacy.${k}.text`)}</p></section>)}
      </main>
      <Foot s={s} />
    </div>
  )
}
