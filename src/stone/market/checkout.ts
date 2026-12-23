/**
 * What happens after an enquiry has been checked and stored. Mostly the workshop replies. When everything asked for has a
 * firm price, can be bought now, and a payment provider is set up, the visitor is also given a link to pay at once
 * (`sendEnquiry` in src/server/handlers/market.ts decides; docs/PAYMENTS.md explains).
 */
export type Next = { kind: 'reply' } | { kind: 'pay'; url: string }
