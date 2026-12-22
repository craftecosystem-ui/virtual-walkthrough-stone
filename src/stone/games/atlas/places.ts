/**
 * Where each work comes from, for the works whose label names one place that can be found on a map: a site, a town, a valley or an
 * island no more than about a hundred kilometres across. Left out on purpose: labels that name only a country or a wide region
 * (Gandhara, Bengal, the Cyclades), labels that say "probably", the gravestone carved in one country and found in another, "Rome"
 * where it may mean the empire rather than the city, places I could not confirm in the gazetteer, and all the workshop's own pieces.
 * Latitude and longitude in degrees from Wikidata (CC0), looked up on 23 December 2026.
 */
export interface Place { lat: number; lon: number; site: string }
const AT: Record<string, [number, number]> = {
  Gyeongju: [35.85, 129.217], Logierait: [56.648, -3.68], Yerevan: [40.181, 44.514], 'Bhoga Nandeeshwara Temple': [13.387, 77.698], Angkor: [13.444, 103.856], Saqqara: [29.85, 31.233], Palmyra: [34.55, 38.27], 'Arslan Tash': [36.849, 38.409], Salamis: [35.183, 33.9], Athens: [37.972, 23.727], 'San Lorenzo': [17.733, -94.8], 'Rapa Nui': [-27.12, -109.35], 'Bad Salzuflen': [52.083, 8.747], 'the Strath of Kildonan': [58.156, -3.845], Podvelež: [43.298, 17.93], Drumcliff: [54.333, -8.5], Nimrud: [36.098, 43.329], Kawa: [19.102, 30.526], 'Gebel Barkal': [18.537, 31.828], Pattadakal: [15.951, 75.815], Bharhut: [24.447, 80.845], Sarnath: [25.381, 83.021], Girsu: [31.565, 46.19], Persepolis: [29.935, 52.89], Tarragona: [41.117, 1.253], 'Sant Cugat': [41.474, 2.085], Dijon: [47.322, 5.017], Yaxchilan: [16.9, -90.967], Chavín: [-9.593, -77.178], Amaravati: [16.576, 80.357], Konark: [19.887, 86.095], Halebidu: [13.213, 75.995], Aihole: [16.021, 75.882], Mathura: [27.492, 77.674], Nagarjunakonda: [16.52, 79.239], 'Boca Chica': [18.454, -69.606],
}
const SITE: Record<string, string> = {
  'seongdeok-lion': 'Gyeongju', 'seongdeok-guardian': 'Gyeongju', 'seongdeok-official': 'Gyeongju', 'seongdeok-zodiac': 'Gyeongju', 'pictish-cross': 'Logierait', khachkar: 'Yerevan', 'temple-wall': 'Bhoga Nandeeshwara Temple', 'temple-pillar': 'Bhoga Nandeeshwara Temple', 'baphuon-relief': 'Angkor', 'bayon-relief': 'Angkor', 'false-door': 'Saqqara', 'palmyra-man': 'Palmyra', 'tribute-bearer': 'Arslan Tash', dionysos: 'Salamis', 'parthenon-cavalcade': 'Athens', caryatid: 'Athens', 'olmec-head': 'San Lorenzo', moai: 'Rapa Nui', 'hand-axe': 'Bad Salzuflen', 'stone-bowl': 'the Strath of Kildonan', stecak: 'Podvelež', 'high-cross': 'Drumcliff', lamassu: 'Nimrud', 'protective-spirit': 'Nimrud', 'amun-ram': 'Kawa', 'amenhotep-lion': 'Gebel Barkal', ardhanarishvara: 'Pattadakal', 'bharhut-rail': 'Bharhut', 'sarnath-buddha': 'Sarnath', gudea: 'Girsu', 'persepolis-courtiers': 'Persepolis', 'opus-sectile': 'Tarragona', 'sirens-capital': 'Sant Cugat', mourner: 'Dijon', 'yaxchilan-lintel': 'Yaxchilan', 'cabeza-clava': 'Chavín', amaravati: 'Amaravati', rahu: 'Konark', 'hoysala-ganesha': 'Halebidu', 'aihole-door': 'Aihole', 'empty-throne': 'Mathura', 'fiery-pillar': 'Nagarjunakonda', 'taino-cemi': 'Boca Chica', 'musicians-capital': 'Sant Cugat',
}
export const PLACES: Record<string, Place> = Object.fromEntries(Object.entries(SITE).map(([id, site]) => [id, { lat: AT[site][0], lon: AT[site][1], site }]))

const R = Math.PI / 180
/** Great-circle distance in kilometres. */
export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) { const h = Math.sin(((b.lat - a.lat) * R) / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(((b.lon - a.lon) * R) / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))) }
/** A hundred at the place itself, about half at 1,200 km, a little for the right side of the world. */
export const points = (d: number) => Math.round(100 * Math.exp(-Math.max(0, d - 60) / 1700))
/** The label's own way of saying how far. */
export const say = (d: number) => (d < 60 ? 'On the spot' : `${(d < 1000 ? Math.round(d / 10) * 10 : Math.round(d / 100) * 100).toLocaleString('en')} km away`)
/** `n` works for a round, never two from one site. */
export function deal(ids: readonly string[], n: number, rnd: () => number): string[] { const o = ids.filter((i) => PLACES[i]); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } const seen = new Set<string>(); return o.filter((i) => !seen.has(PLACES[i].site) && seen.add(PLACES[i].site)).slice(0, n) }
