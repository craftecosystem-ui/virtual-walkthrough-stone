/**
 * Finds words that a visitor sees and that no translator has been given: text typed straight into a page, a spoken label, an alternative
 * text, a sentence in the code. `node scripts/words/loose.mjs` lists them; tests/unit/stone-words.test.ts lets none through.
 * What is meant to stay as it is carries `lang="en"` on the element, or stands in STAYS with the reason.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

/** Not for visitors, or given to the translators in another way. */
const OUT = [/^src\/stone\/i18n\//, /^src\/stone\/world\//, /^src\/stone\/engine\/film\.ts$/, /^src\/stone\/staff\//, /^src\/stone\/content\//, /^app\/(admin|api|media)\//, /^app\/landing\/words\.ts$/, /^src\/stone\/market\/rules\.ts$/]
/** The older parts a visitor of this museum still meets. */
const MORE = ['src/museum/pwa/ServiceWorkerRegistration.tsx', 'src/museum/pwa/UpdateToast.tsx']
/** Waits for its final wording, and is given to the translators then. */
const CARVING = /^The figures, stories and creepers on the walls/
/** Words that stay, by file: names, and what only the workshop or a machine reads. */
const STAYS = {
  'src/stone/market/parts.tsx': ['Leave this empty'], // a field no person sees
  'src/stone/games/atlas/places.ts': [/^[\w ]+$/], // the places as the labels write them, never shown
  'src/stone/ui/Hud.tsx': ['W A S D'], 'src/stone/ui/Panel.tsx': [/^Shift \w$/], // keys
  'src/stone/ui/content.ts': ['CC BY 4.0'], 'src/stone/ui/Threshold.tsx': ['DC Handicrafts', 'st-trouble'], 'app/landing/LandingNav.tsx': ['DC Handicrafts', 'IIT Kharagpur'], 'app/page.tsx': ['DC Handicrafts'],
  'app/credits/page.tsx': [/^[\w ,.&]{3,60}$/, CARVING], // the names of scans, their makers, typefaces and programs
  'app/makers/[id]/page.tsx': ['Hidden from visitors'], // curators see it
  'src/stone/market/pay.ts': ['Razorpay', 'Stripe', 'PayPal'],
  'src/stone/market/types.ts': ['About {x}', 'Price on request'], // the studio's own way of writing them
}
const SAID = /^(aria-(label|valuetext|description|roledescription|placeholder)|alt|title|placeholder|label|note|how|text|say)$/
const letters = (s) => /\p{L}{2,}/u.test(s.replace(/\{\w+\}/g, ''))
/** Two words and more in plain writing: not a path, a colour, a selector or a shader. */
const prose = (s) => /^[\p{Lu}“‘][\p{L}’'-]*([ ,.:;?!…]+[\p{L}\d’'“”‘(){}%×-]+)+[ .?!…:)”]*$/u.test(s.trim()) || /^\p{Lu}\p{Ll}{2,}[.?!…]$/u.test(s.trim())
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${dir}/${f.name}`] : []))

export function loose(root) {
  const found = [], at = (p) => path.join(root, p)
  for (const file of [...['src/stone', 'app'].flatMap((d) => files(at(d).replaceAll('\\', '/'))).map((f) => path.relative(root, f).replaceAll('\\', '/')), ...MORE]) {
    if (OUT.some((r) => r.test(file))) continue
    const src = ts.createSourceFile(file, fs.readFileSync(at(file), 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), stays = STAYS[file] ?? []
    const tell = (node, text) => { const s = text.replace(/\s+/g, ' ').trim(); if (!stays.some((x) => (typeof x === 'string' ? x === s : x.test(s)))) found.push({ file, line: src.getLineAndCharacterOfPosition(node.getStart()).line + 1, text: s }) }
    const attributes = (el) => el.attributes.properties.filter(ts.isJsxAttribute)
    const english = (el) => attributes(el).some((a) => a.name.getText() === 'lang' && a.initializer && ts.isStringLiteral(a.initializer) && a.initializer.text === 'en')
    /** `said`: whatever stands here is read or heard. */
    const walk = (node, said) => {
      if (ts.isImportDeclaration(node) || ts.isTypeNode(node) || ts.isThrowStatement(node)) return
      if (ts.isNewExpression(node) && /Error$/.test(node.expression.getText())) return
      if (ts.isCallExpression(node) && (/^(console\.\w+|report|require)$/.test(node.expression.getText()) || /\.(getPropertyValue|querySelector(All)?|test|getExtension)$/.test(node.expression.getText()))) return
      if (ts.isJsxElement(node) && english(node.openingElement)) { for (const a of attributes(node.openingElement)) walk(a, false); return }
      if (ts.isJsxAttribute(node)) { const name = node.name.getText(); if (name === 'className' || name === 'style' || name === 'd' || name === 'key' || name === 'aria-keyshortcuts') return; if (node.initializer) walk(node.initializer, SAID.test(name)); return }
      if (ts.isJsxText(node)) { if (letters(node.text)) tell(node, node.text); return }
      if (ts.isJsxExpression(node) && node.parent && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) { if (node.expression) walk(node.expression, true); return }
      if (ts.isConditionalExpression(node)) { walk(node.condition, false); walk(node.whenTrue, said); walk(node.whenFalse, said); return }
      if (ts.isBinaryExpression(node)) { const joins = [ts.SyntaxKind.PlusToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(node.operatorToken.kind); walk(node.left, said && joins); walk(node.right, said && (joins || node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)); return }
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) { if (said ? letters(node.text) : prose(node.text)) tell(node, node.text); return }
      if (ts.isTemplateExpression(node)) {
        const bits = [node.head, ...node.templateSpans.map((s) => s.literal)], whole = bits.map((b) => b.text).join('{x}')
        if (said ? bits.some((b) => letters(b.text)) : prose(whole)) tell(node, whole)
        for (const s of node.templateSpans) walk(s.expression, said)
        return
      }
      const through = ts.isParenthesizedExpression(node) || ts.isAsExpression(node)
      ts.forEachChild(node, (n) => walk(n, through && said))
    }
    walk(src, false)
  }
  return found
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const l = loose(process.cwd()); for (const f of l) console.log(`${f.file}:${f.line}  ${f.text}`); console.log(l.length ? `${l.length} without a key` : 'every visible word has a key') }
