// Geometri penanda dipakai bersama oleh peta (Leaflet divIcon) dan legenda/badge (React),
// sehingga bentuk di legenda selalu sama persis dengan bentuk di peta.
import { SEVERITY, PENDING_COLOR, STATUS } from './constants'
import { isVerified } from './selectors'

// Jenis simbol satu laporan: tingkat keparahan bila terverifikasi, selain itu 'pending'.
export const markerKind = (r) => (isVerified(r) ? r.severity : 'pending')

const SHAPES = {
  circle: (fill) => `<circle cx="14" cy="14" r="8.5" fill="${fill}" stroke="#FFFFFF" stroke-width="2"/>`,
  diamond: (fill) => `<polygon points="14,3.5 24.5,14 14,24.5 3.5,14" fill="${fill}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>`,
  // Segitiga untuk tingkat tinggi: bentuk peringatan yang paling mudah dibedakan dari lingkaran dan belah ketupat.
  triangle: (fill) => `<polygon points="14,2.8 25.8,23.6 2.2,23.6" fill="${fill}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>`,
  pending: () =>
    `<circle cx="14" cy="14" r="8.5" fill="#FFFFFF" stroke="#8A877C" stroke-width="2" stroke-dasharray="3.2 2.4"/>` +
    `<circle cx="14" cy="14" r="3" fill="#8A877C"/>`,
}

// Simbol menurut STATUS (mode "Status" di peta). Empat kelas, dibedakan oleh isian dan warna:
// menunggu = lingkaran kosong putus-putus, ditinjau = setengah terisi,
// terverifikasi = terisi penuh, ditindaklanjuti = terisi dengan tanda centang.
export const STATUS_CLASSES = {
  st_pending: { label: 'Menunggu verifikasi', statuses: ['pending'], color: STATUS.pending.dot },
  st_review: { label: 'Sedang ditinjau', statuses: ['under_review'], color: STATUS.under_review.dot },
  st_verified: { label: 'Terverifikasi', statuses: ['verified'], color: STATUS.verified.dot },
  st_action: { label: 'Ditindaklanjuti', sub: 'Bantuan direncanakan atau selesai', statuses: ['assistance_planning', 'completed'], color: STATUS.completed.dot },
}
export const statusClassOf = (status) => Object.keys(STATUS_CLASSES).find((k) => STATUS_CLASSES[k].statuses.includes(status)) || 'st_pending'
// Simbol sesuai mode peta: 'severity' (tingkat keparahan) atau 'status' (alur verifikasi).
export const symbolOf = (r, symbology = 'severity') => (symbology === 'status' ? statusClassOf(r.verificationStatus) : markerKind(r))
const STATUS_SHAPES = {
  st_pending: () => SHAPES.pending(),
  st_review: () => {
    const c = STATUS_CLASSES.st_review.color
    return `<circle cx="14" cy="14" r="8.5" fill="#FFFFFF" stroke="${c}" stroke-width="2.4"/><path d="M14 5.5 A8.5 8.5 0 0 0 14 22.5 Z" fill="${c}"/><circle cx="14" cy="14" r="10.5" fill="none" stroke="#FFFFFF" stroke-width="1.6"/>`
  },
  st_verified: () => `<circle cx="14" cy="14" r="8.5" fill="${STATUS_CLASSES.st_verified.color}" stroke="#FFFFFF" stroke-width="2"/>`,
  st_action: () => `<circle cx="14" cy="14" r="9" fill="${STATUS_CLASSES.st_action.color}" stroke="#FFFFFF" stroke-width="2"/><path d="M10 14.2l2.7 2.7 5.4-5.6" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
}

// kind: 'low' | 'medium' | 'high' | 'pending' | salah satu kelas status 'st_*'
export const kindColor = (kind) => (Object.prototype.hasOwnProperty.call(STATUS_CLASSES, kind) ? STATUS_CLASSES[kind].color : kind === 'pending' ? PENDING_COLOR : (SEVERITY[kind]?.color || PENDING_COLOR))

export function glyphInner(kind) {
  if (Object.prototype.hasOwnProperty.call(STATUS_SHAPES, kind)) return STATUS_SHAPES[kind]()
  if (kind === 'pending') return SHAPES.pending()
  const s = Object.prototype.hasOwnProperty.call(SEVERITY, kind) ? SEVERITY[kind] : null
  if (!s || !SHAPES[s.shape]) return SHAPES.pending()
  return SHAPES[s.shape](s.color)
}

export function markerSVG(kind, { size = 26, selected = false } = {}) {
  const color = kindColor(kind)
  const halo = selected
    ? `<circle class="ta-pulse" cx="14" cy="14" r="12" fill="${color}" opacity=".4"/><circle cx="14" cy="14" r="13" fill="none" stroke="#252824" stroke-width="1.6"/>`
    : ''
  return `<svg width="${size}" height="${size}" viewBox="0 0 28 28" overflow="visible" aria-hidden="true" style="filter:drop-shadow(0 1px 2px rgba(37,40,36,.3))">${halo}${glyphInner(kind)}</svg>`
}

// Penanda klaster: angka di tengah, cincin luar menunjukkan komposisi (tingkat atau status).
export function clusterSVG(counts, total) {
  const size = total >= 10 ? 46 : 40
  const r = size / 2 - 3
  const c = size / 2
  const order = ['high', 'medium', 'low', 'pending', 'st_action', 'st_verified', 'st_review', 'st_pending'].map((k) => [k, kindColor(k)])
  let angle = -Math.PI / 2
  const gap = total > 1 ? 0.08 : 0
  const arcs = order
    .filter(([k]) => counts[k])
    .map(([k, color]) => {
      const sweep = (counts[k] / total) * Math.PI * 2
      const a0 = angle + gap / 2
      const a1 = angle + sweep - gap / 2
      angle += sweep
      if (sweep >= Math.PI * 2 - 0.001) return `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="4"/>`
      const large = a1 - a0 > Math.PI ? 1 : 0
      const p = (a) => `${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`
      return `<path d="M${p(a0)} A${r},${r} 0 ${large} 1 ${p(a1)}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="butt"/>`
    })
    .join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="filter:drop-shadow(0 2px 4px rgba(37,40,36,.3))">
    <circle cx="${c}" cy="${c}" r="${r + 2.5}" fill="#FFFFFF" fill-opacity=".96"/>
    <circle cx="${c}" cy="${c}" r="${r - 3.5}" fill="#203B32"/>
    ${arcs}
    <text x="${c}" y="${c}" dy=".35em" text-anchor="middle" font-family="DM Sans Variable, sans-serif" font-weight="600" font-size="${total >= 10 ? 14 : 13}" fill="#F5F2E9">${total}</text>
  </svg>`
}
