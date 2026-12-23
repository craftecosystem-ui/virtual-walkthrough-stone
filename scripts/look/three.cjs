/** For a bake that made six copies of a pillar (run 51357447239): keeps the three that are used. */
const fs = require('node:fs'), f = 'public/world/manifest.json', m = JSON.parse(fs.readFileSync(f, 'utf8')), h = m.rooms.hall
h.copies = h.copies.filter((c) => !c.error || [0.005, 0.012, 0.02].includes(c.error)); fs.writeFileSync(f, JSON.stringify(m)); console.log(h.copies.length, 'copies')
