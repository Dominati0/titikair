import { useId } from 'react'
import { SEVERITY } from '../../lib/constants'

// Indikator tetes air: tetesan terisi sesuai skor kondisi (0–max), dengan permukaan bergelombang.
// Warna mengikuti tingkat keparahan; angka selalu ditulis di sampingnya agar tidak bergantung pada warna.
export default function DropGauge({ score, max = 18, level = 'medium', size = 64, label }) {
  const id = useId().replace(/:/g, '')
  const pct = Math.max(0, Math.min(1, score / max))
  const color = SEVERITY[level]?.color || '#203B32'
  const top = 6 + (1 - pct) * 52 // tinggi permukaan air di dalam tetesan (koordinat 0–64)
  const drop = 'M32 3C22 16 12 28 12 40a20 20 0 0 0 40 0C52 28 42 16 32 3Z'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={label || `Skor kondisi ${score} dari ${max}`} className="shrink-0 overflow-visible">
      <defs>
        <clipPath id={`c${id}`}><path d={drop} /></clipPath>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".95" />
          <stop offset="1" stopColor={color} stopOpacity=".55" />
        </linearGradient>
      </defs>
      <path d={drop} fill="rgba(37,40,36,.06)" />
      <g clipPath={`url(#c${id})`}>
        <g className="ta-wave" style={{ transform: `translateY(${top}px)` }}>
          <path d="M-64 4 Q-56 0 -48 4 T-32 4 T-16 4 T0 4 T16 4 T32 4 T48 4 T64 4 T80 4 T96 4 T112 4 T128 4 V80 H-64Z" fill={`url(#g${id})`} />
          <path d="M-64 6 Q-56 2 -48 6 T-32 6 T-16 6 T0 6 T16 6 T32 6 T48 6 T64 6 T80 6 T96 6 T112 6 T128 6" fill="none" stroke="#FFFFFF" strokeOpacity=".35" strokeWidth="1" />
        </g>
      </g>
      <path d={drop} fill="none" stroke={color} strokeOpacity=".7" strokeWidth="1.5" />
      <ellipse cx="24" cy="30" rx="2.5" ry="5" fill="#fff" fillOpacity=".18" transform="rotate(25 24 30)" />
    </svg>
  )
}
