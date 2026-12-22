import type { ReactNode } from 'react'
import { Foot, Head } from '../Frame'
import '../../src/stone/market/market.css'

export function Shell({ children }: { children: ReactNode }) { return <div className="pg"><Head /><main id="main" className="mk mk--light mk-page">{children}</main><Foot /></div> }
export const Shut = () => <><h1>The bazaar is closed for a moment</h1><p className="mk-lead" style={{ marginTop: 18 }}>Its shelves could not be read. Please try again in a minute. <a href="/guide">Read about the works</a> meanwhile.</p></>
