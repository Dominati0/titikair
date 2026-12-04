import { ArrowRight } from 'lucide-react'
import { STATUS, STATUS_FLOW } from '../../lib/constants'
import { StatusBadge } from '../ui/Badge'
import { fmtDate } from '../../lib/format'

// Arti status saat ini dalam bahasa sehari-hari, ditambah langkah berikutnya.
// Dipakai di halaman konfirmasi, pelacakan, dan detail lokasi agar penjelasannya selalu sama.
export function StatusNote({ record, className = '' }) {
  const s = STATUS[record.verificationStatus]
  if (!s) return null
  const last = record.history?.[record.history.length - 1]
  const idx = STATUS_FLOW.indexOf(record.verificationStatus)
  return (
    <div className={`rounded-sm border border-line bg-paper px-4 py-3.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <StatusBadge status={record.verificationStatus} />
        {idx >= 0 && <span className="tnum text-xs text-ink-faint">Tahap {idx + 1} dari {STATUS_FLOW.length}</span>}
        {last && <span className="text-xs text-ink-faint">Diperbarui {fmtDate(last.date)}</span>}
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-ink">{s.desc}</p>
      {record.verificationStatus === 'rejected' && last?.note && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">Alasan: {last.note}</p>}
      {s.next && (
        <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-relaxed text-ink-soft">
          <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span><span className="font-medium text-ink">Berikutnya:</span> {s.next}</span>
        </p>
      )}
    </div>
  )
}

// Daftar arti semua status. Ditampilkan di balik <details> supaya tidak memenuhi layar.
export function StatusGuide({ open = false, className = '' }) {
  return (
    <details className={`group ${className}`} open={open}>
      <summary className="cursor-pointer list-none text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink [&::-webkit-details-marker]:hidden">
        Apa arti setiap status?
      </summary>
      <ol className="mt-4 divide-y divide-line border-y border-line">
        {[...STATUS_FLOW, 'rejected'].map((k, i) => (
          <li key={k} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 py-3 sm:grid-cols-[11rem_1fr]">
            <span className="flex items-start gap-2">
              {k !== 'rejected' && <span className="tnum mt-0.5 w-4 text-xs text-ink-faint">{i + 1}</span>}
              {k === 'rejected' && <span className="w-4" />}
              <StatusBadge status={k} size="sm" />
            </span>
            <span className="col-span-2 text-xs leading-relaxed text-ink-soft sm:col-span-1">{STATUS[k].desc}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-2xs text-ink-faint">Laporan tidak pernah terverifikasi otomatis. Setiap perubahan status dicatat beserta tanggalnya.</p>
    </details>
  )
}
