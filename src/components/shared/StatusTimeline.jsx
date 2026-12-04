import { Check, X } from 'lucide-react'
import { STATUS, STATUS_FLOW } from '../../lib/constants'
import { fmtDate } from '../../lib/format'

// Menampilkan alur PENDING → DITINJAU → TERVERIFIKASI → PERENCANAAN → SELESAI,
// dengan tanggal dan catatan dari riwayat laporan.
export default function StatusTimeline({ record }) {
  const rejected = record.verificationStatus === 'rejected'
  const steps = rejected ? [...STATUS_FLOW.slice(0, 2), 'rejected'] : STATUS_FLOW
  const reached = new Map(record.history.map((h) => [h.status, h]))
  const currentIdx = steps.indexOf(record.verificationStatus)
  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const h = reached.get(s)
        const done = i <= currentIdx
        const current = i === currentIdx
        const isRej = s === 'rejected'
        return (
          <li key={s} className="relative flex gap-3 pb-4 last:pb-0">
            {i < steps.length - 1 && <span className={`absolute left-[9px] top-5 h-[calc(100%-12px)] w-px ${i < currentIdx ? 'bg-emerald' : 'bg-line'}`} aria-hidden />}
            <span
              className={`relative z-10 mt-0.5 grid h-[19px] w-[19px] shrink-0 place-items-center rounded-full border ${
                isRej && done ? 'border-sev-high bg-sev-high text-white' : done ? 'border-emerald bg-emerald text-white' : 'border-ink/20 bg-white'
              } ${current ? 'ring-4 ring-emerald/15' : ''}`}
              aria-hidden
            >
              {done && (isRej ? <X className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-semibold ${done ? 'text-ink' : 'text-ink-faint'}`}>
                {STATUS[s].long}
                {current && <span className="sr-only"> (status saat ini)</span>}
              </p>
              {h && done && (
                <p className="mt-0.5 text-2xs leading-relaxed text-ink-faint">
                  {fmtDate(h.date)}{h.note ? `. ${h.note}` : ''}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
