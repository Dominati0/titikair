import { CheckCircle2, CircleDashed, Clock3, XCircle, HandHeart, Flag } from 'lucide-react'
import { SEVERITY, STATUS } from '../../lib/constants'
import { isVerified } from '../../lib/selectors'
import SeverityGlyph from './SeverityGlyph'

export function SeverityBadge({ severity, indicative = false, size = 'md' }) {
  const s = SEVERITY[severity]
  if (!s) return null
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium text-ink ${size === 'sm' ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs'}`} style={{ background: s.tint }}>
      <SeverityGlyph kind={severity} size={size === 'sm' ? 11 : 13} />
      {indicative ? `${s.label} (indikatif)` : s.label}
    </span>
  )
}

// Badge tingkat yang tahu konteks: laporan yang belum terverifikasi ditampilkan sebagai "Belum terverifikasi".
export function RecordSeverity({ record, size }) {
  if (isVerified(record)) return <SeverityBadge severity={record.severity} size={size} />
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-ink/[.06] font-semibold text-ink-soft ${size === 'sm' ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs'}`}>
      <SeverityGlyph kind="pending" size={size === 'sm' ? 11 : 13} />
      Belum terverifikasi
    </span>
  )
}

const STATUS_ICON = { pending: Clock3, under_review: CircleDashed, verified: CheckCircle2, assistance_planning: HandHeart, completed: Flag, rejected: XCircle }
const TONE = {
  slate: 'bg-ink/[.07] text-ink-soft',
  teal: 'bg-sev-low/15 text-[#2C6544]',
  olive: 'bg-olive/20 text-[#46513B]',
  forest: 'bg-pine text-[#F5F2E9]',
  red: 'bg-sev-high/15 text-danger',
  amber: 'bg-sev-medium/15 text-[#7A5310]',
}

export function StatusBadge({ status, size = 'md' }) {
  const s = STATUS[status]
  if (!s) return null
  const Icon = STATUS_ICON[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${TONE[s.tone]} ${size === 'sm' ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs'}`}>
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden />
      {s.label}
    </span>
  )
}

export function SampleTag({ className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-sm border border-dashed border-ink/30 px-1.5 py-px text-2xs font-semibold text-ink-soft ${className}`} title="Data fiktif untuk demonstrasi">
      Data simulasi
    </span>
  )
}
