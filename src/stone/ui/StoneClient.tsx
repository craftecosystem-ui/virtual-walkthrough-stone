'use client'
import dynamic from 'next/dynamic'
import { Shell } from './Threshold'
import './entry.css'
import './atmosphere.css'
import './stone-ui.css'
import '../i18n/fonts.css'
import './rtl.css'
import './tongues.css'

/** The renderer needs a browser, so only the door is rendered on the server. */
const App = dynamic(() => import('./StoneApp'), { ssr: false, loading: () => <main className="st"><div className="ui-root"><Shell progress={0} /></div></main> })
export function StoneClient({ exhibition }: { exhibition?: string }) { return <App exhibition={exhibition} /> }
