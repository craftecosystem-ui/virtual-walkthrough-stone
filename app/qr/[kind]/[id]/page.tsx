import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { house } from '../../../../src/stone/i18n/more/house'
import { pages } from '../../../../src/stone/i18n/more/pages'
import { spoken, titled, type Search } from '../../../../src/stone/i18n/page'
import type { Tongue } from '../../../../src/stone/i18n/core'
import { ZONES, type ZoneId } from '../../../../src/stone/world/plan'
import { deepLinkUrl, type LinkKind } from '../../../../src/museum/share/deepLink'
import { encodeQR, qrSvgPath } from '../../../../src/museum/share/qr'
import { publishedContent } from '../../../content'
import { PrintButton } from '../../../guide/PrintButton'
import '../../qr.css'

/**
 * /qr/<kind>/<id> — a printable QR label for physical exhibition cross-linking: the item's
 * title and a QR code for its museum link (/gallery#<kind>=<id>).
 * kind: object | zone.
 */
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ kind: string; id: string }>; searchParams: Search }

async function origin(): Promise<string> {
  const env = process.env.NEXT_PUBLIC_SITE_URL
  if (env) return env.replace(/\/+$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (/^(localhost|127\.|\[::1\])/.test(host) ? 'http' : 'https')
  return `${proto}://${host}`
}

async function resolve(kindRaw: string, idRaw: string) {
  if (kindRaw !== 'zone' && kindRaw !== 'object') return null
  const kind: LinkKind = kindRaw, id = decodeURIComponent(idRaw)
  const title = kind === 'zone' ? ZONES.find((z) => z.id === id)?.name : (await publishedContent()).pieces.find((p) => p.id === id)?.title
  return title ? { kind, id, title } : null
}

const named = (w: Tongue, it: { kind: LinkKind; id: string; title: string }) => (it.kind === 'zone' ? w.room(it.id as ZoneId).name : w.line(it.title))

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { w } = await spoken(searchParams), p = w.part(pages)
  const { kind, id } = await params
  const it = await resolve(kind, id)
  return { title: titled(w, it ? p('label.page', { title: named(w, it) }) : p('label.none')), robots: { index: false, follow: false } }
}

export default async function QrLabelPage({ params, searchParams }: Props) {
  const { kind, id } = await params
  const it = await resolve(kind, id)
  if (!it) notFound()
  const sp = await searchParams, { w } = await spoken(searchParams), p = w.part(pages), title = named(w, it)
  const size = sp.size === 'large' ? 'large' : 'small'
  const url = deepLinkUrl(it.kind, it.id, await origin()), lang = w.lang === 'en' ? '' : `&lang=${w.lang}`
  const qr = encodeQR(url)
  const n = qr.size + 8
  return (
    <main className={`qr-page qr-page--${size} st-tongue`} lang={p.lang} dir={w.dir}>
      <div className="qr-tools">
        <PrintButton label={p('label.print')} />
        <a className="qr-tool" href={`?size=${size === 'large' ? 'small' : 'large'}${lang}`}>
          {size === 'large' ? p('label.small') : p('label.large')}
        </a>
        <a className="qr-tool" href={url}>
          {p('label.open')}
        </a>
      </div>
      <article className="qr-label" aria-label={p('label.of', { title })}>
        <svg className="qr-label__code" viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label={p('label.code', { title })}>
          <rect width={n} height={n} fill="#fff" />
          <path d={qrSvgPath(qr)} fill="#1f1b17" />
        </svg>
        <div className="qr-label__text">
          <div className="qr-label__kicker">{p(it.kind === 'zone' ? 'label.room' : 'label.work')} · {w.part(house)('site.name')}</div>
          <h1 className="qr-label__title">{title}</h1>
          <p className="qr-label__cta">{p('label.scan')}</p>
          <p className="qr-label__url">{url.replace(/^https?:\/\//, '')}</p>
        </div>
      </article>
    </main>
  )
}
