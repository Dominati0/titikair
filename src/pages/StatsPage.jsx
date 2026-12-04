import MapTimeline from '../components/geo/MapTimeline'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../store/DataContext'
import StatTile from '../components/ui/StatTile'
import PageHero from '../components/ui/PageHero'
import IndonesiaDotMap from '../components/geo/IndonesiaDotMap'
import { useNavigate } from 'react-router-dom'
import { SEVERITY, SEVERITY_ORDER } from '../lib/constants'
import { isVerified, isVisibleOnMap } from '../lib/selectors'
import { SeverityBadge, SampleTag } from '../components/ui/Badge'
import { SeverityDonut, ProvinceRanking, CauseBars, PopulationHistogram, StatusFlow, MonthlyTrend } from '../components/charts/Charts'
import { byCause, byProvince, getStats, monthlyTrend, populationDistribution, priorityRanking, severityDistribution, statusCounts } from '../lib/selectors'
import { CAUSES, PROVINCES } from '../lib/constants'

function ImpactMap({ records }) {
  const navigate = useNavigate()
  const verified = records.filter(isVerified)
  return (
    <section data-reveal className="card overflow-hidden" aria-labelledby="peta-dampak">
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 id="peta-dampak" className="font-sans text-[0.9375rem] font-semibold">Peta sebaran dampak</h2>
          <p className="mt-0.5 text-xs text-ink-faint">Lokasi terverifikasi. Ukuran lingkaran sebanding dengan jumlah warga terdampak, warna menunjukkan tingkat.</p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          {SEVERITY_ORDER.map((k) => <li key={k} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: SEVERITY[k].color }} />{SEVERITY[k].label}</li>)}
          <li className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full border border-ink-faint" /><span className="h-3.5 w-3.5 rounded-full border border-ink-faint" />Lebih banyak warga</li>
        </ul>
      </header>
      {verified.length ? (
        <IndonesiaDotMap records={verified} mode="population" pulse={false} onSelect={(id) => navigate(`/peta?lokasi=${id}`)} className="px-2 pb-2 pt-3" label="Peta simbol proporsional warga terdampak" />
      ) : (
        <p className="px-5 py-16 text-center text-xs text-ink-faint">Belum ada lokasi terverifikasi di cakupan ini.</p>
      )}
    </section>
  )
}
import { fmtNumber } from '../lib/format'

function PriorityTable({ rows }) {
  return (
    <section className="card" aria-labelledby="prioritas">
      <header className="flex flex-wrap items-end justify-between gap-2 px-5 pb-3 pt-5">
        <div>
          <h2 id="prioritas" className="font-sans text-[0.9375rem] font-semibold">Daftar prioritas</h2>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-ink-faint">
            Lokasi terverifikasi yang belum selesai ditangani, diurutkan menurut indeks prioritas: 80% dari skor kondisi air dan 20% dari skala warga terdampak.
          </p>
        </div>
        <Link to="/tentang#metodologi" className="text-xs font-semibold text-emerald-deep hover:underline">Cara menghitung</Link>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-y border-line text-xs text-ink-soft">
              <th className="px-5 py-2.5 font-semibold">#</th>
              <th className="py-2.5 font-semibold">Lokasi</th>
              <th className="py-2.5 font-semibold">Tingkat</th>
              <th className="py-2.5 font-semibold">Penyebab</th>
              <th className="py-2.5 text-right font-semibold">Warga</th>
              <th className="px-5 py-2.5 text-right font-semibold">Indeks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className="border-b border-line last:border-0 hover:bg-ink/[.02]">
                <td className="tnum px-5 py-3 text-xs text-ink-faint">{i + 1}</td>
                <td className="py-3">
                  <Link to={`/peta?lokasi=${r.id}`} className="font-semibold hover:text-emerald-deep hover:underline">{r.name}</Link>
                  <span className="block text-xs text-ink-faint">{r.regency}, {r.province}</span>
                </td>
                <td className="py-3"><SeverityBadge severity={r.severity} size="sm" /></td>
                <td className="py-3 text-xs text-ink-soft">{CAUSES[r.primaryCause]}</td>
                <td className="tnum py-3 text-right text-xs font-semibold">{fmtNumber(r.affectedPopulation)}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <span className="hidden h-1.5 w-16 rounded-full bg-ink/[.06] sm:block"><span className="block h-1.5 rounded-full bg-forest" style={{ width: `${r.priority}%` }} /></span>
                    <span className="tnum w-7 text-right text-sm font-semibold">{r.priority}</span>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-xs text-ink-faint">Tidak ada lokasi terverifikasi yang menunggu penanganan di cakupan ini.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function StatsPage() {
  const { locations } = useData()
  const navigate = useNavigate()
  const [province, setProvince] = useState('')
  const scoped = useMemo(() => (province ? locations.filter((r) => r.province === province) : locations), [locations, province])
  const stats = getStats(scoped)
  const provinces = PROVINCES.filter((p) => locations.some((r) => r.province === p))

  return (
    <div className="bg-paper">
      <PageHero eyebrow="Laporan" title="Laporan dan statistik" aside={<SampleTag />}>
        Semua grafik dihitung dari data yang sama dengan peta. Grafik tingkat, wilayah, penyebab, dan skala dampak hanya memakai lokasi terverifikasi agar laporan yang belum diperiksa tidak memengaruhi kesimpulan.
      </PageHero>
      <div className="page pb-16">
        <div className="sticky top-16 z-[900] -mx-5 flex flex-wrap items-center gap-3 border-b border-line bg-paper/90 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8">
          <label htmlFor="cakupan" className="text-xs font-semibold text-ink-soft">Cakupan</label>
          <select id="cakupan" className="field w-auto py-1.5" value={province} onChange={(e) => setProvince(e.target.value)}>
            <option value="">Seluruh Indonesia</option>
            {provinces.map((p) => <option key={p}>{p}</option>)}
          </select>
          {province && <button onClick={() => setProvince('')} className="text-xs font-semibold text-emerald-deep hover:underline">Hapus</button>}
          <span className="ml-auto text-xs text-ink-faint">{fmtNumber(scoped.length)} laporan dalam cakupan</span>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-y-8 md:grid-cols-4">
          <StatTile label="Laporan lokasi" value={fmtNumber(stats.total)} note={`${stats.awaiting} menunggu verifikasi`} />
          <StatTile label="Lokasi terverifikasi" value={fmtNumber(stats.verified)} note={`${stats.rejected} laporan ditolak`} className="border-l border-line pl-5" />
          <StatTile label="Warga terdampak" value={fmtNumber(stats.affected)} note="Di lokasi terverifikasi" className="md:border-l md:border-line md:pl-5" />
          <StatTile label="Tingkat tinggi" value={fmtNumber(stats.high)} note={stats.verified ? `${Math.round((stats.high / stats.verified) * 100)}% dari lokasi terverifikasi` : 'Belum ada lokasi terverifikasi'} className="border-l border-line pl-5" />
        </div>

        <section aria-labelledby="linimasa" className="mt-10 border-t border-line pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="linimasa" className="text-2xl">Laporan dari waktu ke waktu</h2>
            <p className="text-xs text-ink-faint">Putar untuk melihat titik muncul bulan demi bulan. Pilih titik untuk membuka detail.</p>
          </div>
          <div className="mt-4"><MapTimeline records={scoped.filter(isVisibleOnMap)} ready onSelect={(id) => navigate(`/peta?lokasi=${id}`)} /></div>
        </section>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className="lg:col-span-2"><ImpactMap records={scoped} /></div>
          <SeverityDonut data={severityDistribution(scoped)} />
          <StatusFlow data={statusCounts(scoped)} />
          <div className="lg:col-span-2"><MonthlyTrend data={monthlyTrend(scoped)} /></div>
          <ProvinceRanking data={byProvince(scoped)} />
          <div className="grid gap-5">
            <CauseBars data={byCause(scoped)} />
            <PopulationHistogram data={populationDistribution(scoped)} />
          </div>
          <div className="lg:col-span-2"><PriorityTable rows={priorityRanking(scoped, 8)} /></div>
        </div>
      </div>
    </div>
  )
}
