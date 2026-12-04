import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { GEO, project, COAST_PATH, DOTS } from '../../data/indonesiaGeo'
import { markerKind } from '../../lib/markerShapes'
import { SEVERITY, PENDING_COLOR, STATUS } from '../../lib/constants'
import { fmtNumber } from '../../lib/format'
import { playDrop } from '../../lib/sound'

const DOT_PATH = (() => {
  let d = ''
  for (let i = 0; i < DOTS.length; i += 2) d += `M${DOTS[i]} ${DOTS[i + 1]}h0`
  return d
})()

// Lapisan peta statis (kisi, garis pantai, 1.695 titik) digambar sekali dan tidak ikut
// digambar ulang saat titik data beranimasi: animasi berada di SVG terpisah di atasnya.
const BaseLayer = memo(function BaseLayer({ vb, scale, perPx, graticule, showLabels }) {
  return (
    <svg viewBox={vb.join(' ')} className="block h-auto w-full" aria-hidden="true">
      {graticule && (
        <g style={{ stroke: 'rgb(var(--line) / .08)' }} strokeWidth={0.6 * scale} fill="none">
          {LNG.map((l) => { const [x] = project(0, l); return <line key={`g${l}`} x1={x} x2={x} y1={0} y2={GEO.height} /> })}
          {LAT.map((l) => { const [, y] = project(l, 100); return <line key={`t${l}`} x1={0} x2={GEO.width} y1={y} y2={y} /> })}
        </g>
      )}
      {showLabels && (
        <g style={{ fill: 'rgb(var(--ink-faint) / .7)' }} fontSize="8.5" fontFamily="inherit">
          {LNG.filter((l) => l % 10 === 0).map((l) => { const [x] = project(0, l); return <text key={`lx${l}`} x={x + 3} y={GEO.height - 4}>{l}°BT</text> })}
          {LAT.map((l) => { const [, y] = project(l, 0); return <text key={`ly${l}`} x={4} y={y - 3}>{l === 0 ? '0°' : l > 0 ? `${l}°LU` : `${-l}°LS`}</text> })}
        </g>
      )}
      <path d={COAST_PATH} style={{ fill: 'rgb(var(--accent) / .05)', stroke: 'rgb(var(--accent) / .22)' }} strokeWidth={0.6 * scale} />
      <path d={DOT_PATH} style={{ stroke: 'rgb(var(--ink) / .2)' }} strokeWidth={Math.max(2.1 * Math.max(scale, 0.55), 1.6 * perPx)} strokeLinecap="round" />
    </svg>
  )
})

const colorOf = (kind) => (kind === 'pending' ? PENDING_COLOR : SEVERITY[kind].color)
const LNG = [95, 100, 105, 110, 115, 120, 125, 130, 135, 140]
const LAT = [5, 0, -5, -10]

// Peta Nusantara berbentuk matriks titik (Natural Earth 1:50m), digambar sebagai SVG statis.
// Titik data diproyeksikan dengan proyeksi yang sama sehingga posisinya akurat.
// mode "severity": warna menurut tingkat; mode "population": ukuran menurut warga terdampak.
export default function IndonesiaDotMap({ records = [], onSelect, viewBox, mode = 'severity', graticule = true, pulse = false, appear = true, className = '', label = 'Peta sebaran lokasi laporan di Indonesia' }) {
  const [hover, setHover] = useState(null)
  const wrap = useRef(null)
  const [renderW, setRenderW] = useState(0)
  useEffect(() => {
    const el = wrap.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setRenderW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const vb = viewBox || [0, 0, GEO.width, GEO.height]
  // Satuan SVG per piksel layar: menjaga titik tetap terlihat (min ~7px) di layar sempit.
  const perPx = renderW ? vb[2] / renderW : vb[2] / GEO.width
  const maxPop = Math.max(1, ...records.map((r) => r.affectedPopulation || 0))
  const points = useMemo(
    () => records.map((r) => {
      const [x, y] = project(r.latitude, r.longitude)
      const kind = markerKind(r)
      const rad = mode === 'population' ? 3 + Math.sqrt((r.affectedPopulation || 0) / maxPop) * 13 : kind === 'high' ? 5 : 4
      return { r, x, y, kind, rad }
    }).sort((a, b) => b.rad - a.rad),
    [records, mode, maxPop],
  )
  const h = hover && points.find((p) => p.r.id === hover)
  const scale = vb[2] / GEO.width

  return (
    <div ref={wrap} className={`relative ${className}`}>
      <BaseLayer vb={vb} scale={scale} perPx={Number(perPx.toFixed(3))} graticule={graticule} showLabels={graticule && !viewBox} />
      <svg viewBox={vb.join(' ')} className="absolute inset-0 block h-full w-full [will-change:transform]" role="img" aria-label={label}>
        {points.map(({ r, x, y, kind, rad }, i) => {
          const c = colorOf(kind)
          const rr = Math.max(rad * Math.max(scale, 0.45), 3.6 * perPx)
          return (
            <g
              key={r.id}
              role={onSelect ? 'button' : undefined}
              tabIndex={onSelect ? 0 : undefined}
              aria-label={`${r.name}, ${r.regency}: ${kind === 'pending' ? 'belum terverifikasi' : `tingkat ${SEVERITY[kind].label.toLowerCase()}`}`}
              className={onSelect ? 'cursor-pointer outline-none' : ''}
              onMouseEnter={() => setHover(r.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(r.id)}
              onBlur={() => setHover(null)}
              onClick={() => { playDrop(); onSelect?.(r.id) }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(r.id) } }}
            >
              {appear && <circle cx={x} cy={y} r={rr} fill="none" stroke={c} strokeWidth={Math.max(1.2 * scale, perPx)} className="ta-ripple" />}
              {pulse && (kind === 'high' || kind === 'pending') && (
                <circle cx={x} cy={y} r={rr} fill="none" stroke={c} strokeWidth={Math.max(1.2 * scale, perPx)} className="ta-ping" style={{ animationDelay: `${(i % 7) * 0.37}s` }} />
              )}
              <circle cx={x} cy={y} r={rr} className={appear ? 'ta-appear' : undefined} fill={c} fillOpacity={mode === 'population' ? 0.55 : 1} style={{ stroke: hover === r.id ? 'rgb(var(--ink))' : 'rgb(var(--canvas))' }} strokeWidth={Math.max((hover === r.id ? 1.6 : 1.2) * scale, perPx)} />
              {kind === 'pending' && mode !== 'population' && <circle cx={x} cy={y} r={rr * 0.42} style={{ fill: 'rgb(var(--canvas))' }} className={appear ? 'ta-appear' : undefined} />}
            </g>
          )
        })}
      </svg>
      {h && (
        <div
          className="pointer-events-none absolute z-10 w-56 -translate-x-1/2 animate-drop-in rounded-md border border-line bg-raised/95 p-3 shadow-panel backdrop-blur"
          style={{ left: `${((h.x - vb[0]) / vb[2]) * 100}%`, top: `calc(${((h.y - vb[1]) / vb[3]) * 100}% + 14px)` }}
          role="tooltip"
        >
          <p className="text-sm font-semibold leading-tight text-ink">{h.r.name}</p>
          <p className="mt-0.5 text-xs text-ink-faint">{h.r.regency}, {h.r.province}</p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-ink-soft"><span className="h-2 w-2 rounded-full" style={{ background: colorOf(h.kind) }} />{h.kind === 'pending' ? STATUS[h.r.verificationStatus].label : `Tingkat ${SEVERITY[h.kind].label.toLowerCase()}`}</span>
            <span className="tnum font-semibold text-ink">{fmtNumber(h.r.affectedPopulation)} jiwa</span>
          </div>
        </div>
      )}
    </div>
  )
}

// Kotak tampilan (viewBox) untuk memperbesar wilayah tertentu, misal Nusa Tenggara.
export function regionViewBox(west, north, east, south) {
  const [x0, y0] = project(north, west)
  const [x1, y1] = project(south, east)
  return [x0, y0, x1 - x0, y1 - y0]
}
