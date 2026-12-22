'use client'
import dynamic from 'next/dynamic'
import { Shell } from './Threshold'
import './stone-ui.css'
import '../i18n/fonts.css'

/** The renderer needs a browser, so only the door is rendered on the server. */
const App = dynamic(() => import('./StoneApp'), { ssr: false, loading: () => <main className="st"><Shell progress={0} /></main> })
export function StoneClient({ exhibition }: { exhibition?: string }) { return <App exhibition={exhibition} /> }
