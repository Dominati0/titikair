const nf = new Intl.NumberFormat('id-ID')
const df = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const mf = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' })

export const fmtNumber = (n) => nf.format(Math.round(Number(n) || 0))

export function fmtCompact(n) {
  const v = Number(n) || 0
  if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(1).replace('.', ',').replace(',0', '')} M`
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1).replace('.', ',').replace(',0', '')} jt`
  if (Math.abs(v) >= 1e4) return `${(v / 1e3).toFixed(1).replace('.', ',').replace(',0', '')} rb`
  return fmtNumber(v)
}

export const fmtRupiah = (n) => `Rp${fmtNumber(n)}`
export const fmtRupiahCompact = (n) => `Rp${fmtCompact(n)}`

export function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z')
  return Number.isNaN(d.getTime()) ? '—' : df.format(d)
}

export function fmtMonth(key) {
  const d = new Date(`${key}-01T00:00:00Z`)
  return mf.format(d)
}

export function fmtCoord(lat, lng) {
  const la = Number(lat)
  const lo = Number(lng)
  return `${Math.abs(la).toFixed(3)}° ${la < 0 ? 'LS' : 'LU'}, ${Math.abs(lo).toFixed(3)}° BT`
}

export const todayISO = () => new Date().toISOString().slice(0, 10)
