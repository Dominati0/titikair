import { regionOf } from './geo'
// Semua angka di aplikasi berasal dari fungsi di file ini, sehingga beranda,
// peta, statistik, dan admin selalu menampilkan angka yang sama.
import { CAUSES, SEVERITY_ORDER, STATUS, VERIFIED_STATUSES, UNVERIFIED_STATUSES } from './constants'
import { priorityIndex } from './assessment'

export const isVerified = (r) => VERIFIED_STATUSES.includes(r.verificationStatus)
export const isUnverified = (r) => UNVERIFIED_STATUSES.includes(r.verificationStatus)
export const isVisibleOnMap = (r) => r.verificationStatus !== 'rejected'

export function getStats(records) {
  const verified = records.filter(isVerified)
  return {
    total: records.length,
    verified: verified.length,
    affected: verified.reduce((s, r) => s + (r.affectedPopulation || 0), 0),
    high: verified.filter((r) => r.severity === 'high').length,
    awaiting: records.filter(isUnverified).length,
    pending: records.filter((r) => r.verificationStatus === 'pending').length,
    underReview: records.filter((r) => r.verificationStatus === 'under_review').length,
    rejected: records.filter((r) => r.verificationStatus === 'rejected').length,
    provinces: new Set(verified.map((r) => r.province)).size,
  }
}

export const EMPTY_FILTERS = {
  query: '',
  region: '',
  province: '',
  regency: '',
  severities: [],
  statuses: [],
  causes: [],
  sources: [],
  qualities: [],
  distances: [],
  includeRejected: false,
}

export function countActiveFilters(f) {
  return (
    (f.query ? 1 : 0) + (f.region ? 1 : 0) + (f.province ? 1 : 0) + (f.regency ? 1 : 0) +
    f.severities.length + f.statuses.length + f.causes.length + (f.includeRejected ? 1 : 0) +
    (f.sources?.length || 0) + (f.qualities?.length || 0) + (f.distances?.length || 0)
  )
}

const normalize = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function filterRecords(records, f) {
  const q = normalize(f.query).trim()
  return records.filter((r) => {
    if (!f.includeRejected && r.verificationStatus === 'rejected' && !f.statuses.includes('rejected')) return false
    if (q && !normalize(`${r.name} ${r.regency} ${r.province} ${r.id}`).includes(q)) return false
    if (f.region && regionOf(r.province) !== f.region) return false
    if (f.province && r.province !== f.province) return false
    if (f.regency && r.regency !== f.regency) return false
    if (f.severities.length) {
      // "pending" pada filter tingkat berarti laporan yang belum terverifikasi.
      const key = isVerified(r) ? r.severity : 'pending'
      if (!f.severities.includes(key)) return false
    }
    if (f.statuses.length && !f.statuses.includes(r.verificationStatus)) return false
    if (f.causes.length && !f.causes.includes(r.primaryCause)) return false
    if (f.sources?.length && !f.sources.includes(r.waterSource)) return false
    if (f.qualities?.length && !f.qualities.includes(Number(r.assessment?.quality))) return false
    if (f.distances?.length && !f.distances.includes(Number(r.assessment?.distance))) return false
    return true
  })
}

export function regenciesFor(records, province) {
  return [...new Set(records.filter((r) => !province || r.province === province).map((r) => r.regency))].sort()
}

export function severityDistribution(records) {
  const v = records.filter(isVerified)
  return SEVERITY_ORDER.map((k) => ({ key: k, value: v.filter((r) => r.severity === k).length }))
}

export function byProvince(records) {
  const map = new Map()
  records.filter(isVerified).forEach((r) => {
    const row = map.get(r.province) || { province: r.province, high: 0, medium: 0, low: 0, total: 0, people: 0 }
    row[r.severity] += 1
    row.total += 1
    row.people += r.affectedPopulation || 0
    map.set(r.province, row)
  })
  return [...map.values()].sort((a, b) => b.total - a.total || b.high - a.high || b.people - a.people)
}

export function byCause(records) {
  const v = records.filter(isVerified)
  return Object.entries(CAUSES)
    .map(([key, label]) => {
      const rows = v.filter((r) => r.primaryCause === key)
      return { key, label, value: rows.length, people: rows.reduce((s, r) => s + r.affectedPopulation, 0) }
    })
    // "Belum diketahui" hanya tampil bila ada datanya; kategori nyata tetap tampil walau nol.
    .filter((c) => c.key !== 'unknown' || c.value > 0)
    .sort((a, b) => ((a.key === 'other' || a.key === 'unknown') - (b.key === 'other' || b.key === 'unknown')) || b.value - a.value)
}

export const POPULATION_BUCKETS = [
  { key: 'b1', label: '< 250', min: 0, max: 249 },
  { key: 'b2', label: '250–499', min: 250, max: 499 },
  { key: 'b3', label: '500–999', min: 500, max: 999 },
  { key: 'b4', label: '1.000–2.499', min: 1000, max: 2499 },
  { key: 'b5', label: '≥ 2.500', min: 2500, max: Infinity },
]

export function populationDistribution(records) {
  const v = records.filter(isVerified)
  return POPULATION_BUCKETS.map((b) => {
    const rows = v.filter((r) => r.affectedPopulation >= b.min && r.affectedPopulation <= b.max)
    return { ...b, value: rows.length, people: rows.reduce((s, r) => s + r.affectedPopulation, 0) }
  })
}

export function statusCounts(records) {
  return Object.keys(STATUS).map((k) => ({ key: k, label: STATUS[k].label, value: records.filter((r) => r.verificationStatus === k).length }))
}

// Laporan per bulan berdasarkan tanggal laporan, dipisah menurut status saat ini.
export function monthlyTrend(records) {
  if (!records.length) return []
  const months = records.map((r) => r.reportDate.slice(0, 7)).sort()
  const [start, end] = [months[0], months[months.length - 1]]
  const out = []
  let [y, m] = start.split('-').map(Number)
  const [ey, em] = end.split('-').map(Number)
  while (y < ey || (y === ey && m <= em)) {
    const key = `${y}-${String(m).padStart(2, '0')}`
    const rows = records.filter((r) => r.reportDate.startsWith(key))
    out.push({
      key,
      verified: rows.filter(isVerified).length,
      awaiting: rows.filter(isUnverified).length,
      rejected: rows.filter((r) => r.verificationStatus === 'rejected').length,
      total: rows.length,
    })
    m += 1
    if (m > 12) { m = 1; y += 1 }
  }
  return out
}

export function priorityRanking(records, limit = 8) {
  return records
    .filter(isVerified)
    .filter((r) => r.verificationStatus !== 'completed')
    .map((r) => ({ ...r, priority: priorityIndex(r) }))
    .sort((a, b) => b.priority - a.priority || b.affectedPopulation - a.affectedPopulation)
    .slice(0, limit)
}
