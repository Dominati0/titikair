import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LabelList, Sector, AreaChart, Area } from 'recharts'
import { PieChart as PieIcon, BarChartHorizontal } from 'lucide-react'
import ChartCard from './ChartCard'
import ChartTooltip, { AXIS, GRID, ANIM } from './ChartTooltip'
import EmptyState from '../ui/EmptyState'
import SeverityGlyph from '../ui/SeverityGlyph'
import { SEVERITY, STATUS, PENDING_COLOR } from '../../lib/constants'
import { fmtMonth, fmtNumber } from '../../lib/format'

const pct = (v, t) => (t ? `${Math.round((v / t) * 100)}%` : '0%')
const Empty = () => <EmptyState icon={PieIcon} title="Belum ada data terverifikasi" compact>Grafik akan terisi setelah admin memverifikasi laporan di cakupan ini.</EmptyState>

// A. Sebaran tingkat keparahan — donat dengan angka total di tengah.
export function SeverityDonut({ data }) {
  const [active, setActive] = useState(null)
  const total = data.reduce((s, d) => s + d.value, 0)
  const shown = active != null ? data[active] : null
  return (
    <ChartCard
      title="Sebaran tingkat keparahan"
      subtitle="Lokasi terverifikasi menurut kerangka penilaian proyek"
      table={{ columns: ['Tingkat', 'Lokasi', 'Porsi'], rows: data.map((d) => [SEVERITY[d.key].label, d.value, pct(d.value, total)]) }}
    >
      {!total ? <Empty /> : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-52 w-52 shrink-0">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="key"
                  innerRadius="70%"
                  outerRadius="96%"
                  paddingAngle={2}
                  cornerRadius={3}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  activeIndex={active ?? undefined}
                  activeShape={(p) => <Sector {...p} outerRadius={p.outerRadius + 4} />}
                  onMouseEnter={(_, i) => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  {...ANIM}
                >
                  {data.map((d) => <Cell key={d.key} fill={SEVERITY[d.key].color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-live="polite">
              <span className="serif-num text-4xl leading-none">{shown ? shown.value : total}</span>
              <span className="mt-1 text-2xs font-medium text-ink-faint">{shown ? `tingkat ${SEVERITY[shown.key].label.toLowerCase()}` : 'lokasi terverifikasi'}</span>
            </div>
          </div>
          <ul className="w-full flex-1 divide-y divide-line">
            {data.map((d, i) => (
              <li key={d.key} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} className={`flex items-center gap-3 py-2.5 transition-opacity ${active != null && active !== i ? 'opacity-50' : ''}`}>
                <SeverityGlyph kind={d.key} size={16} />
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{SEVERITY[d.key].label}</span>
                  <span className="block text-2xs leading-snug text-ink-faint">{SEVERITY[d.key].summary}</span>
                </span>
                <span className="tnum text-sm font-semibold">{d.value}</span>
                <span className="tnum w-9 text-right text-xs text-ink-faint">{pct(d.value, total)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  )
}

// B. Peringkat provinsi — batang horizontal bertumpuk menurut tingkat.
export function ProvinceRanking({ data }) {
  const navigate = useNavigate()
  const keys = ['high', 'medium', 'low']
  const height = Math.max(160, data.length * 38 + 30)
  return (
    <ChartCard
      className="h-full"
      title="Peringkat provinsi"
      subtitle="Jumlah lokasi terverifikasi. Pilih batang untuk membuka provinsi itu di peta."
      table={{ columns: ['Provinsi', 'Tinggi', 'Sedang', 'Rendah', 'Total', 'Warga'], rows: data.map((d) => [d.province, d.high, d.medium, d.low, d.total, fmtNumber(d.people)]) }}
    >
      {!data.length ? <Empty /> : (
        <>
          <Legend items={keys.map((k) => ({ kind: k, label: SEVERITY[k].label }))} />
          <div className="min-h-0 flex-1" style={{ minHeight: height }}>
            <ResponsiveContainer>
              <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, left: 0, bottom: 0 }} barCategoryGap={10}>
                <CartesianGrid {...GRID} horizontal={false} />
                <XAxis type="number" allowDecimals={false} {...AXIS} />
                <YAxis type="category" dataKey="province" width={152} interval={0} {...AXIS} tick={{ ...AXIS.tick, fill: '#252824', fontWeight: 600 }} />
                <Tooltip cursor={{ fill: 'rgba(37,40,36,.05)' }} content={<ChartTooltip rows={(p) => [...p.map((x) => ({ color: x.color, label: SEVERITY[x.dataKey].label, value: x.value })), { label: 'Warga terdampak', value: fmtNumber(p[0].payload.people) }]} />} />
                {keys.map((k, i) => (
                  <Bar key={k} dataKey={k} stackId="s" fill={SEVERITY[k].color} barSize={16} stroke="#FFFFFF" strokeWidth={2} radius={i === keys.length - 1 ? [0, 4, 4, 0] : 0} onClick={(d) => navigate(`/peta?provinsi=${encodeURIComponent(d.province)}`)} className="cursor-pointer" {...ANIM}>
                    {i === keys.length - 1 && <LabelList dataKey="total" position="right" offset={8} style={{ fill: '#252824', fontSize: 11, fontWeight: 700 }} />}
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </ChartCard>
  )
}

function Legend({ items }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5 text-2xs font-medium text-ink-soft">
          {it.kind ? <SeverityGlyph kind={it.kind} size={12} /> : <span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} />}
          {it.label}
        </li>
      ))}
    </ul>
  )
}

// C. Penyebab — satu seri, satu warna; label nilai di ujung batang.
export function CauseBars({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <ChartCard
      title="Penyebab utama"
      subtitle="Lokasi terverifikasi menurut penyebab kelangkaan"
      table={{ columns: ['Penyebab', 'Lokasi', 'Warga'], rows: data.map((d) => [d.label, d.value, fmtNumber(d.people)]) }}
    >
      {!total ? <Empty /> : (
        <ul className="space-y-3.5">
          {data.map((d) => (
            <li key={d.key} className="group" title={`${d.label}: ${d.value} lokasi, ${fmtNumber(d.people)} warga`}>
              <div className="mb-1 flex items-baseline justify-between text-xs">
                <span className="font-semibold text-ink">{d.label}</span>
                <span className="text-ink-faint"><span className="tnum font-semibold text-ink">{d.value}</span> lokasi<span className="hidden sm:inline">, {fmtNumber(d.people)} warga</span></span>
              </div>
              <div className="h-2 rounded-full bg-ink/[.06]">
                <div className="h-2 rounded-full bg-aqua/80 transition-[width] duration-700 ease-out group-hover:bg-aqua" style={{ width: `${Math.max(d.value ? 3 : 0, (d.value / Math.max(...data.map((x) => x.value))) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  )
}

// D. Sebaran jumlah warga terdampak per lokasi — histogram dengan kelas terurut.
export function PopulationHistogram({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const people = data.reduce((s, d) => s + d.people, 0)
  return (
    <ChartCard
      title="Skala dampak per lokasi"
      subtitle={`Jumlah lokasi menurut warga terdampak. Total ${fmtNumber(people)} jiwa.`}
      table={{ columns: ['Warga terdampak', 'Lokasi', 'Total warga'], rows: data.map((d) => [d.label, d.value, fmtNumber(d.people)]) }}
    >
      {!total ? <Empty /> : (
        <div className="h-56">
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 20, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid {...GRID} vertical={false} />
              <XAxis dataKey="label" {...AXIS} interval={0} />
              <YAxis allowDecimals={false} {...AXIS} />
              <Tooltip cursor={{ fill: 'rgba(37,40,36,.05)' }} content={<ChartTooltip title={(p) => `${p[0].payload.label} jiwa`} rows={(p) => [{ label: 'Lokasi', value: p[0].value }, { label: 'Total warga', value: fmtNumber(p[0].payload.people) }]} />} />
              <Bar dataKey="value" fill="#203B32" radius={[4, 4, 0, 0]} maxBarSize={24} {...ANIM}>
                <LabelList dataKey="value" position="top" offset={6} style={{ fill: '#252824', fontSize: 11, fontWeight: 700 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}

// E. Status verifikasi — alur bertahap, termasuk laporan ditolak.
const STATUS_SHADE = { pending: '#D6CFBE', under_review: PENDING_COLOR, verified: '#9AA68A', assistance_planning: '#5B7065', completed: '#203B32', rejected: '#C4553A' }
export function StatusFlow({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <ChartCard title="Status verifikasi" subtitle={`Seluruh ${fmtNumber(total)} laporan, termasuk yang belum terverifikasi dan ditolak`} table={{ columns: ['Status', 'Laporan', 'Porsi'], rows: data.map((d) => [d.label, d.value, pct(d.value, total)]) }}>
      {!total ? <EmptyState icon={BarChartHorizontal} title="Belum ada laporan" compact /> : (
        <ol className="space-y-2.5">
          {data.map((d, i) => (
            <li key={d.key} className={`grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 ${d.key === 'rejected' ? 'mt-4 border-t border-dashed border-line pt-3.5' : ''}`}>
              <span className="flex items-center gap-2 text-xs font-medium text-ink">
                <span className="tnum w-4 text-2xs text-ink-faint">{d.key === 'rejected' ? '' : i + 1}</span>
                {STATUS[d.key].label}
              </span>
              <span className="h-3.5 rounded-sm bg-ink/[.05]">
                <span className="block h-3.5 rounded-sm transition-[width] duration-700 ease-out" style={{ width: `${d.value ? Math.max(2, (d.value / max) * 100) : 0}%`, background: STATUS_SHADE[d.key] }} />
              </span>
              <span className="tnum text-right text-xs font-semibold">{d.value}</span>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  )
}

// F. Tren bulanan — kolom bertumpuk terverifikasi vs belum terverifikasi.
export function MonthlyTrend({ data }) {
  const series = [
    { key: 'verified', label: 'Terverifikasi', color: '#203B32' },
    { key: 'awaiting', label: 'Belum terverifikasi', color: '#D29A2E' },
  ]
  const peak = data.reduce((m, d) => (d.total > (m?.total || 0) ? d : m), null)
  return (
    <ChartCard
      title="Laporan masuk per bulan"
      subtitle={peak ? `Menurut tanggal laporan, ditumpuk menurut status. Puncak pada ${fmtMonth(peak.key)} dengan ${peak.total} laporan. Laporan ditolak tidak digambar.` : 'Menurut tanggal laporan'}
      table={{ columns: ['Bulan', 'Terverifikasi', 'Belum', 'Ditolak', 'Total'], rows: data.map((d) => [fmtMonth(d.key) + ' ' + d.key.slice(0, 4), d.verified, d.awaiting, d.rejected, d.total]) }}
    >
      {!data.length ? <Empty /> : (
        <>
          <Legend items={series} />
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  {series.map((x) => (
                    <linearGradient key={x.key} id={`g-${x.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={x.color} stopOpacity={0.35} />
                      <stop offset="1" stopColor={x.color} stopOpacity={0.02} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="key" tickFormatter={fmtMonth} {...AXIS} interval={0} />
                <YAxis allowDecimals={false} {...AXIS} />
                <Tooltip cursor={{ stroke: 'rgba(37,40,36,.25)', strokeWidth: 1 }} content={<ChartTooltip title={(p, l) => `${fmtMonth(l)} ${String(l).slice(0, 4)}`} rows={(p) => [...p.map((x) => ({ color: x.stroke, label: x.name, value: x.value })), { label: 'Ditolak', value: p[0].payload.rejected }]} />} />
                {series.map((x) => (
                  <Area key={x.key} type="monotone" dataKey={x.key} name={x.label} stackId="t" stroke={x.color} strokeWidth={2} fill={`url(#g-${x.key})`} activeDot={{ r: 4, stroke: '#FBF9F4', strokeWidth: 2 }} {...ANIM} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </ChartCard>
  )
}
