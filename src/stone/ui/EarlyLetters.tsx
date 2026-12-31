import { BARE, EARLY } from './lettering'

/** Stands right behind the opening block on a page the server sends. */
export const EarlyLetters = () => (
  <>
    <script dangerouslySetInnerHTML={{ __html: EARLY }} />
    <noscript><style>{BARE}</style></noscript>
  </>
)
