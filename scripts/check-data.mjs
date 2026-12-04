import { readFileSync } from 'node:fs'
const root = process.argv[2] || new URL('..', import.meta.url).pathname
const L = JSON.parse(readFileSync(`${root}/src/data/locations.json`))
const I = JSON.parse(readFileSync(`${root}/src/data/initiatives.json`))
const { assess } = await import(`${root}/src/lib/assessment.js`)
const today = new Date().toISOString().slice(0, 10)
const issues = []
const ids = new Set()
for (const r of L) {
  if (ids.has(r.id)) issues.push(`${r.id} duplikat`); ids.add(r.id)
  const a = assess(r.assessment)
  if (a.level !== r.severity) issues.push(`${r.id} tingkat tersimpan ${r.severity} != hasil penilaian ${a.level} (skor ${a.score})`)
  const h = r.history || []
  if (!h.length) issues.push(`${r.id} tanpa riwayat`)
  if (h.length && h[h.length - 1].status !== r.verificationStatus) issues.push(`${r.id} status ${r.verificationStatus} != riwayat terakhir ${h[h.length - 1].status}`)
  for (let i = 1; i < h.length; i++) if (h[i].date < h[i - 1].date) issues.push(`${r.id} riwayat tidak urut`)
  if (h[0] && h[0].date < r.reportDate) issues.push(`${r.id} riwayat sebelum tanggal laporan`)
  if (r.reportDate > today || h.some((x) => x.date > today)) issues.push(`${r.id} tanggal di masa depan`)
  if (!(r.affectedPopulation > 0)) issues.push(`${r.id} populasi tidak valid`)
  if (r.assessment.population === undefined) issues.push(`${r.id} tanpa skor populasi`)
}
for (const i of I) {
  const loc = L.find((r) => r.id === i.locationId)
  if (!loc) { issues.push(`${i.id} lokasi ${i.locationId} tidak ada`); continue }
  if (!['verified', 'assistance_planning', 'completed'].includes(loc.verificationStatus)) issues.push(`${i.id} terkait lokasi belum terverifikasi (${loc.verificationStatus})`)
  if (i.status === 'completed' && loc.verificationStatus !== 'completed') issues.push(`${i.id} inisiatif selesai tapi lokasi ${loc.id} berstatus ${loc.verificationStatus}`)
  if (i.status !== 'completed' && loc.verificationStatus === 'completed') issues.push(`${i.id} lokasi selesai tapi inisiatif ${i.status}`)
}
console.log(issues.length ? issues.join('\n') : 'tidak ada masalah', `\n(${L.length} lokasi, ${I.length} inisiatif)`)
