/** Studio light on every piece, in the piece's own space (+z = the way it faces). Baked by scripts/pieces/finish.mjs, used by the shader. */
const unit = (v: [number, number, number]): [number, number, number] => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l] }
/** From the upper left and in front: low enough to rake across relief. */
export const KEY_DIR = unit([-0.72, 0.78, 0.62])
/** From behind, right: draws the edge out of the dark. */
export const RIM_DIR = unit([0.8, 0.55, -0.62])
