// Pemeriksaan sanitasi data dan URL. Tidak membutuhkan browser.
import { readFileSync } from 'node:fs'
import {
  escapeHtml,
  isSafeHref,
  isSafeImageSrc,
  photoSrc,
  sanitizeLocation,
  sanitizeMyReports,
  sanitizeStore,
} from '../src/lib/security.js'

const root = new URL('..', import.meta.url).pathname
const locations = JSON.parse(readFileSync(`${root}/src/data/locations.json`))
const initiatives = JSON.parse(readFileSync(`${root}/src/data/initiatives.json`))
const issues = []
const ok = (name, cond) => { if (!cond) issues.push(name) }

const store = sanitizeStore({ locations, initiatives }, { locations: [], initiatives: [] })
ok(`seed lokasi lolos sanitasi (${store.locations.length}/${locations.length})`, store.locations.length === locations.length)
ok(`seed inisiatif lolos sanitasi (${store.initiatives.length}/${initiatives.length})`, store.initiatives.length === initiatives.length)

ok('tolak javascript: pada foto', !isSafeImageSrc('javascript:alert(1)'))
ok('tolak data:text/html pada foto', !isSafeImageSrc('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='))
ok('tolak SVG pada foto', !isSafeImageSrc('data:image/svg+xml;base64,PHN2Zy8+'))
ok('terima JPEG data URL', isSafeImageSrc('data:image/jpeg;base64,/9j/4AAQ'))
ok('photoSrc objek aman', photoSrc({ src: 'data:image/png;base64,iVBORw0KGgo=' }) === 'data:image/png;base64,iVBORw0KGgo=')
ok('photoSrc javascript kosong', photoSrc({ src: 'javascript:alert(1)' }) === '')

ok('escapeHtml menetralkan tag', escapeHtml('<img src=x onerror=alert(1)>') === '&lt;img src=x onerror=alert(1)&gt;')
ok('href javascript ditolak', !isSafeHref('javascript:alert(1)'))
ok('href https diterima', isSafeHref('https://unsplash.com/photos/hYFt6InTIKE'))
ok('href relatif diterima', isSafeHref('./photos/hero-air-640.jpg'))

const poisoned = sanitizeLocation({
  ...locations[0],
  name: '<img src=x onerror=alert(1)>Desa',
  photos: [{ name: 'x', src: 'javascript:alert(1)' }, { name: 'ok', src: 'data:image/jpeg;base64,/9j/4AAQ' }],
  reporter: 'a'.repeat(500),
})
ok('nama lokasi dipotong dan tidak mengeksekusi HTML (teks biasa)', poisoned && poisoned.name.startsWith('<img'))
ok('foto berbahaya dibuang', poisoned && poisoned.photos.length === 1 && poisoned.photos[0].src.startsWith('data:image/jpeg'))
ok('kontak pelapor dipotong', poisoned && poisoned.reporter.length === 120)

ok('id laporan liar dibuang dari daftar lacak', sanitizeMyReports(['TA-001', 'javascript:alert(1)', '../x']).join() === 'TA-001')
ok('rekaman tanpa koordinat valid dibuang', sanitizeLocation({ ...locations[0], latitude: 999 }) === null)

if (issues.length) {
  console.error(issues.join('\n'))
  process.exit(1)
}
console.log(`tidak ada masalah\n(${store.locations.length} lokasi, ${store.initiatives.length} inisiatif)`)
