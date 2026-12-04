import { useMemo } from 'react'
import { ArrowRight } from 'lucide-react'
import { useData } from '../../store/DataContext'
import StatTile from '../../components/ui/StatTile'
import { SampleTag, SeverityBadge, StatusBadge } from '../../components/ui/Badge'
import { StatusFlow } from '../../components/charts/Charts'
import { getStats, isUnverified, statusCounts } from '../../lib/selectors'
import { STATUS } from '../../lib/constants'
import { fmtDate, fmtNumber } from '../../lib/format'

export default function AdminOverview({ go }) {
  const { locations } = useData()
  const s = getStats(locations)
  const queue = useMemo(() => locations.filter(isUnverified).sort((a, b) => b.reportDate.localeCompare(a.reportDate)), [locations])
  const activity = useMemo(
    () => locations.flatMap((r) => r.history.map((h, i) => ({ ...h, r, k: `${r.id}-${i}` }))).sort((a, b) => b.date.localeCompare(a.date) || b.k.localeCompare(a.k)).slice(0, 7),
    [locations],
  )
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl">Ringkasan</h1>
          <p className="mt-1 text-sm text-ink-soft">Angka di sini sama dengan yang tampil di beranda, peta, dan statistik.</p>
        </div>
        <SampleTag />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-y-6 rounded-md border border-line bg-ivory p-5 md:grid-cols-4">
        <StatTile label="Total laporan" value={fmtNumber(s.total)} note={`${s.rejected} ditolak`} />
        <StatTile label="Perlu ditinjau" value={fmtNumber(s.awaiting)} note={`${s.pending} menunggu, ${s.underReview} ditinjau`} className="border-l border-line pl-5" />
        <StatTile label="Terverifikasi" value={fmtNumber(s.verified)} note="Termasuk perencanaan dan selesai" className="md:border-l md:border-line md:pl-5" />
        <StatTile label="Tingkat tinggi" value={fmtNumber(s.high)} note="Di antara lokasi terverifikasi" className="border-l border-line pl-5" />
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <section className="rounded-md border border-line bg-ivory">
          <header className="flex items-center justify-between px-5 pt-5">
            <h2 className="font-sans text-[0.9375rem] font-semibold">Antrean verifikasi</h2>
            <button onClick={() => go('laporan')} className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-deep hover:underline">Buka semua <ArrowRight className="h-3.5 w-3.5" aria-hidden /></button>
          </header>
          <ul className="mt-3 divide-y divide-line">
            {queue.slice(0, 6).map((r) => (
              <li key={r.id}>
                <button onClick={() => go('laporan', { id: r.id })} className="grid w-full grid-cols-[4rem_1fr_auto] items-center gap-3 px-5 py-3 text-left hover:bg-ink/[.02]">
                  <span className="tnum text-xs font-semibold text-ink-faint">{r.id}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{r.name}</span>
                    <span className="block truncate text-xs text-ink-faint">{r.regency}, {fmtDate(r.reportDate)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <StatusBadge status={r.verificationStatus} size="sm" />
                    <SeverityBadge severity={r.severity} indicative size="sm" />
                  </span>
                </button>
              </li>
            ))}
            {!queue.length && <li className="px-5 py-10 text-center text-xs text-ink-faint">Tidak ada laporan yang menunggu. Antrean bersih.</li>}
          </ul>
        </section>
        <StatusFlow data={statusCounts(locations)} />
      </div>
      <section className="mt-5 rounded-md border border-line bg-ivory p-5">
        <h2 className="font-sans text-[0.9375rem] font-semibold">Aktivitas terbaru</h2>
        <ol className="mt-4 space-y-3">
          {activity.map((a) => (
            <li key={a.k} className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="tnum w-24 shrink-0 text-xs text-ink-faint">{fmtDate(a.date)}</span>
              <span className="font-semibold">{a.r.name}</span>
              <span className="text-ink-soft">menjadi {STATUS[a.status].label.toLowerCase()}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
