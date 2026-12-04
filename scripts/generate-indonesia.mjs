// Membangkitkan geometri Indonesia (garis pantai + matriks titik) dari Natural Earth 1:50m (world-atlas).
// Hasilnya statis di src/data/indonesiaGeo.js, sehingga aplikasi tidak perlu memuat data peta besar.
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'

const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)))
const countries = feature(topo, topo.objects.countries)
const idn = countries.features.find((f) => f.id === '360')
if (!idn) throw new Error('Indonesia tidak ditemukan')

export const BOUNDS = { west: 94.6, east: 141.2, north: 6.4, south: -11.2 }
const K = 20 // piksel per derajat
const W = (BOUNDS.east - BOUNDS.west) * K
const H = (BOUNDS.north - BOUNDS.south) * K
const px = (lng) => +((lng - BOUNDS.west) * K).toFixed(1)
const py = (lat) => +((BOUNDS.north - lat) * K).toFixed(1)

const polys = idn.geometry.type === 'MultiPolygon' ? idn.geometry.coordinates : [idn.geometry.coordinates]
// garis pantai (abaikan pulau sangat kecil agar ringan)
const ringArea = (r) => Math.abs(r.reduce((s, [x1, y1], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + (x1 * y2 - x2 * y1) }, 0) / 2)
const path = polys
  .flatMap((p) => p.slice(0, 1))
  .filter((r) => ringArea(r) > 0.004)
  .map((r) => 'M' + r.map(([x, y]) => `${px(x)},${py(y)}`).join('L') + 'Z')
  .join('')

function inRing(x, y, r) {
  let inside = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]; const [xj, yj] = r[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
const inLand = (x, y) => polys.some((p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h)))

const STEP = 0.3
const dots = []
for (let lat = BOUNDS.north - STEP / 2; lat > BOUNDS.south; lat -= STEP) {
  for (let lng = BOUNDS.west + STEP / 2; lng < BOUNDS.east; lng += STEP) {
    if (inLand(lng, lat)) dots.push([px(lng), py(lat)])
  }
}

const out = `// DIBANGKITKAN oleh scripts/generate-indonesia.mjs dari Natural Earth 1:50m (domain publik). Jangan diedit manual.
export const GEO = { width: ${W.toFixed(0)}, height: ${H.toFixed(0)}, k: ${K}, west: ${BOUNDS.west}, north: ${BOUNDS.north} }
export const project = (lat, lng) => [(lng - GEO.west) * GEO.k, (GEO.north - lat) * GEO.k]
export const COAST_PATH = ${JSON.stringify(path)}
export const DOTS = ${JSON.stringify(dots.flat())}
`
writeFileSync(new URL('../src/data/indonesiaGeo.js', import.meta.url), out)
console.log({ W, H, dots: dots.length, pathKB: (path.length / 1024).toFixed(1), fileKB: (out.length / 1024).toFixed(1) })
