/**
 * THE SEAM FOR PAYMENT. The server calls `checkout.after` once, when an enquiry has been checked and stored, and hands
 * its answer to the visitor's browser, which shows it (Thanks in parts.tsx). Today nothing is paid here: the workshop
 * replies. To take payment, the owner first decides on provider, tax, delivery and refunds; then add a kind to `Next`
 * (say `{ kind: 'pay'; url: string }`), return it here for enquiries whose every item has a price, and show it in
 * Thanks. Prices come from the stored enquiry, which the server filled in, never from the browser.
 */
import type { Enquiry } from './types'

export type Next = { kind: 'reply' }
export interface Checkout { after: (e: Pick<Enquiry, 'id' | 'ref' | 'purpose' | 'items'>) => Promise<Next> }
export const checkout: Checkout = { after: () => Promise.resolve({ kind: 'reply' }) }
