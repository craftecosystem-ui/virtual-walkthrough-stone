/** What each demonstration says and when. Pure data: the panel, the 3D and the tests read the same script. Its words lie in src/stone/i18n/more/making.ts. */
import { making } from '../i18n/more/making'

type Name = keyof typeof making
type StepKey = { [K in Name]: `${K}.text` extends Name ? K : never }[Name]
type Tool = Name extends infer K ? (K extends `tool.${infer T}` ? T : never) : never
/** `name`, `text` and `tools` are the English; a visitor reads `key`, `key`.text and `hand` in their own language. */
export interface Step { at: number; key: StepKey; hand: `tool.${Tool}`[]; name: string; text: string; tools: string[] }
export interface Script { seconds: number; steps: Step[] }
const step = (at: number, key: StepKey, ...tools: Tool[]): Step => { const hand = tools.map((t) => `tool.${t}` as const); return { at, key, hand, name: making[key], text: making[`${key}.text`], tools: hand.map((t) => making[t]) } }

export const SCRIPT: Record<string, Script> = {
  'making-quarry': { seconds: 58, steps: [
    step(0, 'quarry.read', 'inked-string'),
    step(0.13, 'quarry.holes', 'hand-drill', 'hammer'),
    step(0.38, 'quarry.wedges', 'feathers', 'wedges'),
    step(0.5, 'quarry.strike', 'hammer'),
    step(0.7, 'quarry.wait', 'patience'),
    step(0.8, 'quarry.parts', 'crowbar'),
  ] },
  'making-figure': { seconds: 74, steps: [
    step(0, 'figure.draw', 'red-ochre', 'square', 'rule'),
    step(0.12, 'figure.rough', 'punch', 'heavy-hammer'),
    step(0.33, 'figure.point', 'point-chisel', 'hammer'),
    step(0.52, 'figure.claw', 'claw-chisel', 'mallet'),
    step(0.68, 'figure.flat', 'flat-chisel', 'mallet'),
    step(0.83, 'figure.rub', 'abrasive-stones', 'water'),
    step(0.95, 'figure.figure'),
  ] },
  'making-jali': { seconds: 62, steps: [
    step(0, 'jali.circles', 'compasses'),
    step(0.15, 'jali.crossings', 'straight-edge', 'scriber'),
    step(0.28, 'jali.drill', 'bow-drill'),
    step(0.46, 'jali.cells', 'small-chisel', 'mallet'),
    step(0.68, 'jali.bevel', 'flat-chisel', 'file'),
    step(0.86, 'jali.light', 'sun'),
  ] },
  'making-lathe': { seconds: 60, steps: [
    step(0, 'lathe.fix', 'pitch', 'great-wheel'),
    step(0.12, 'lathe.true', 'iron-turning-bar'),
    step(0.28, 'lathe.outside', 'turning-bar', 'rest'),
    step(0.47, 'lathe.hollow', 'long-iron'),
    step(0.66, 'lathe.bands', 'pointed-bar'),
    step(0.78, 'lathe.polish', 'fine-grit', 'water'),
    step(0.9, 'lathe.down'),
  ] },
  'making-inlay': { seconds: 72, steps: [
    step(0, 'parchin.wash', 'red-earth', 'steel-scriber'),
    step(0.14, 'parchin.slice', 'wire-bow', 'grit-and-water'),
    step(0.29, 'parchin.grind', 'grinding-wheel'),
    step(0.42, 'parchin.beds', 'fine-chisel', 'small-hammer'),
    step(0.56, 'parchin.set', 'paste', 'tweezers'),
    step(0.76, 'parchin.flush', 'flat-rubbing-stone', 'water'),
    step(0.88, 'parchin.polish', 'polishing-powder', 'wax'),
  ] },
  'making-gold': { seconds: 60, steps: [
    step(0, 'gold.cup'),
    step(0.08, 'gold.draw', 'brush'),
    step(0.235, 'gold.beds', 'cutting-point'),
    step(0.455, 'gold.wire', 'gold-wire', 'tweezers'),
    step(0.635, 'gold.gems', 'rubies', 'emeralds', 'gold-foil'),
    step(0.83, 'gold.burnish', 'burnisher'),
    step(0.95, 'gold.done'),
  ] },
}
/** Which step t falls in. */
export const stepAt = (steps: { at: number }[], t: number) => { let k = 0; for (let i = 0; i < steps.length; i++) if (t >= steps[i].at - 1e-6) k = i; return k }
/** The last moment of a step: what is shown when nothing may move. */
export const stepEnd = (steps: { at: number }[], k: number) => (k + 1 < steps.length ? steps[k + 1].at - 1e-4 : 1)
