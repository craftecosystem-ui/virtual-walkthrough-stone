import { SITE } from '../src/site'

/** The head and foot shared by the pages that are read rather than walked. */
export function Head() {
  return (
    <>
      <a className="pg-skip" href="#main">Skip to the page</a>
      <header className="pg-head"><a className="pg-name" href="/">{SITE.shortName}</a><nav aria-label="Site"><a href="/guide">All the works</a><a href="/bazaar">Bazaar</a><a href="/credits">Credits</a><a className="pg-enter" href="/gallery">Enter</a></nav></header>
    </>
  )
}
export function Foot() {
  return <footer className="pg-foot"><p>{SITE.shortName}</p><nav aria-label="Footer"><a href="/gallery">Enter</a><a href="/guide">Read it as a page</a><a href="/bazaar">The Bazaar</a><a href="/credits">Credits and licences</a><a href="/privacy">What we keep</a><a href="/admin">For curators</a></nav></footer>
}
