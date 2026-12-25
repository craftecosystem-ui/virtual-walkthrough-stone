/**
 * Lays blocks of four by four points into a finished light sheet in the place of those that lie there (browlight.json, made by browfill.mjs): the ceiling's light under the faces of brows.mjs. The sheet is only
 * unpacked and packed again without loss, so every other point stays what it was.
 */
import zlib from 'node:zlib'
/** `list`, coarseness by coarseness: which blocks (`at`), and their sixteen bytes each, layer after layer. */
export function exchanged(ktx, list) {
  const levels = ktx.readUInt32LE(40), layers = ktx.readUInt32LE(32); if (ktx.readUInt32LE(44) !== 2 || list.length !== levels) throw new Error('a sheet packed otherwise')
  const raw = list.map(({ at, blocks }, l) => { const o = 80 + 24 * l, from = Number(ktx.readBigUInt64LE(o)), d = zlib.zstdDecompressSync(ktx.subarray(from, from + Number(ktx.readBigUInt64LE(o + 8)))), one = d.length / layers, b = Buffer.from(blocks, 'base64'); if (b.length !== at.length * layers * 16) throw new Error('blocks are missing'); for (let y = 0; y < layers; y++) at.forEach((p, k) => b.copy(d, y * one + p * 16, (y * at.length + k) * 16, (y * at.length + k + 1) * 16)); return d })
  // the finest picture lies last in the file; what comes before the pictures stays as it is
  const first = Math.min(...raw.map((_, l) => Number(ktx.readBigUInt64LE(80 + 24 * l)))), head = Buffer.from(ktx.subarray(0, first)), parts = [head]; let to = first
  for (let l = levels - 1; l >= 0; l--) { const z = zlib.zstdCompressSync(raw[l], { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 } }); head.writeBigUInt64LE(BigInt(to), 80 + 24 * l); head.writeBigUInt64LE(BigInt(z.length), 88 + 24 * l); parts.push(z); to += z.length }
  return Buffer.concat(parts)
}
