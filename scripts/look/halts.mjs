/** What a page's thread did in certain spans of its own clock, out of a profile (Profiler.stop) taken with `now`, the page's performance.now() at that moment: `(from, to)` gives the functions with the most time of their own, and with all they call. */
export function halts({ nodes, samples: ids, timeDeltas, startTime, endTime }, now) {
  const by = new Map(nodes.map((x) => [x.id, x])), up = new Map(); for (const x of nodes) for (const k of x.children ?? []) up.set(k, x.id)
  const samples = []; { let t = startTime; ids.forEach((id, i) => { t += timeDeltas[i]; samples.push([id, (t - endTime) / 1000 + now, (timeDeltas[i + 1] ?? 0) / 1000]) }) }
  const name = (x) => { const f = by.get(x).callFrame; return `${f.functionName || '-'}:${f.lineNumber > 0 ? f.lineNumber + ':' : ''}${f.columnNumber}` }, top = (m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([k, w]) => `${Math.round(w)} ${k}`).join(', ')
  const within = (from, to) => { const own = new Map(), all = new Map(), add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v); for (const [id, t, w] of samples) { if (t < from || t >= to) continue; add(own, name(id), w); const seen = new Set(); for (let x = id; x !== undefined; x = up.get(x)) { const k = name(x); if (!seen.has(k)) { seen.add(k); add(all, k, w) } } } return `itself ${top(own)}\n        with all it calls ${top(all)}` }
  return { samples, by, within }
}
