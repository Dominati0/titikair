import { useEffect, useMemo, useState } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import IndonesiaDotMap from './IndonesiaDotMap'
import { monthlyTrend } from '../../lib/selectors'
import { fmtMonth } from '../../lib/format'
import { playDrop } from '../../lib/sound'

// Putar ulang waktu: titik laporan muncul bulan demi bulan saat beranda dibuka.
export default function MapTimeline({ records, onSelect, ready }) {
  const trend = useMemo(() => monthlyTrend(records), [records])
  const months = trend.map((d) => d.key)
  const last = months.length - 1
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [idx, setIdx] = useState(reduce ? last : 0)
  const [playing, setPlaying] = useState(false)
  const started = useState(false)
  useEffect(() => {
    if (ready && !reduce && !started[0]) { started[1](true); const t = setTimeout(() => setPlaying(true), 500); return () => clearTimeout(t) }
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => {
      setIdx((i) => {
        if (i >= last) { setPlaying(false); return last }
        playDrop(0.75 + (i + 1) * 0.06, 0.05)
        return i + 1
      })
    }, 620)
    return () => clearInterval(t)
  }, [playing, last])
  const cutoff = months[Math.min(idx, last)] || '9999-12'
  const shown = useMemo(() => records.filter((r) => r.reportDate.slice(0, 7) <= cutoff), [records, cutoff])
  const maxN = Math.max(1, ...trend.map((d) => d.total))
  const atEnd = idx >= last
  const toggle = () => {
    if (playing) return setPlaying(false)
    if (atEnd) setIdx(0)
    setPlaying(true)
  }
  return (
    <>
      <IndonesiaDotMap records={shown} onSelect={onSelect} />
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" onClick={toggle} className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-ink/[.05] pl-2 pr-3.5 text-sm text-ink hover:bg-ink/[.09]" aria-label={playing ? 'Jeda animasi' : atEnd ? 'Putar ulang dari Januari' : 'Lanjutkan animasi'}>
          <span className="grid h-6 w-6 place-items-center rounded-full bg-aqua text-onaccent">
            {playing ? <Pause className="h-3 w-3" aria-hidden /> : atEnd ? <RotateCcw className="h-3 w-3" aria-hidden /> : <Play className="h-3 w-3" aria-hidden />}
          </span>
          {playing ? 'Jeda' : atEnd ? 'Putar ulang' : 'Lanjutkan'}
        </button>
        <div className="flex min-w-[240px] flex-1 items-end gap-1" role="group" aria-label="Pilih bulan">
          {trend.map((d, i) => (
            <button
              key={d.key}
              type="button"
              onClick={() => { setPlaying(false); setIdx(i) }}
              aria-pressed={i === idx}
              aria-label={`Tampilkan laporan sampai ${fmtMonth(d.key)} ${d.key.slice(0, 4)}`}
              className="group flex flex-1 flex-col items-center gap-1"
            >
              <span className="flex h-7 w-full items-end">
                <span className={`w-full rounded-t-sm transition-colors duration-300 ${i <= idx ? 'bg-aqua' : 'bg-ink/15 group-hover:bg-ink/30'}`} style={{ height: `${Math.max(12, (d.total / maxN) * 100)}%` }} />
              </span>
              <span className={`text-[0.6875rem] ${i === idx ? 'font-medium text-ink' : 'text-ink-faint'}`}>{fmtMonth(d.key)}</span>
            </button>
          ))}
        </div>
        <p className="tnum min-w-[11rem] text-sm text-ink-soft" aria-live="polite">
          <span className="text-xl font-semibold text-ink">{shown.length}</span> laporan hingga {fmtMonth(cutoff)} {cutoff.slice(0, 4)}
        </p>
      </div>
    </>
  )
}

