import { Link } from 'react-router-dom'
import SeverityGlyph from '../ui/SeverityGlyph'
import { SEVERITY, SEVERITY_ORDER } from '../../lib/constants'
import { clusterSVG, STATUS_CLASSES } from '../../lib/markerShapes'
import { DENSITY_BINS } from './IncidentMap'
import { BOUNDARY_SOURCE } from '../../lib/geo'

// Legenda mengikuti simbologi aktif: tingkat keparahan atau status laporan.
export default function MapLegend({ counts, compact = false, symbology = 'severity', provinces = 'off' }) {
  const items = symbology === 'status'
    ? Object.entries(STATUS_CLASSES).map(([k, c]) => ({ kind: k, label: c.label, sub: c.sub }))
    : [
        ...SEVERITY_ORDER.map((k) => ({ kind: k, label: `Tingkat ${SEVERITY[k].label.toLowerCase()}`, sub: 'Terverifikasi' })),
        { kind: 'pending', label: 'Belum terverifikasi', sub: 'Menunggu atau sedang ditinjau' },
      ]
  return (
    <div className="w-[14.5rem] rounded-md bg-ivory/95 p-3 shadow-float">
      <p className="mb-2 text-xs font-semibold text-ink">{symbology === 'status' ? 'Status laporan' : 'Tingkat keparahan'}</p>
      <ul className="space-y-1.5">
        {items.map((i) => (
          <li key={i.kind} className="flex items-center gap-2.5 text-xs">
            <SeverityGlyph kind={i.kind} size={18} />
            <span className="flex-1">
              <span className="block font-semibold leading-tight text-ink">{i.label}</span>
              {!compact && i.sub && <span className="block text-2xs leading-tight text-ink-faint">{i.sub}</span>}
            </span>
            {counts && <span className="tnum text-2xs font-semibold text-ink-soft">{counts[i.kind] || 0}</span>}
          </li>
        ))}
        {!compact && (
          <li className="flex items-center gap-2.5 border-t border-line pt-2 text-xs">
            <span className="block h-[18px] w-[18px] shrink-0" aria-hidden dangerouslySetInnerHTML={{ __html: clusterSVG(symbology === 'status' ? { st_pending: 1, st_verified: 1, st_action: 1 } : { high: 1, medium: 1, low: 1 }, 3).replace(/width="40" height="40"/, 'width="18" height="18"') }} />
            <span className="text-2xs leading-tight text-ink-faint">Klaster: angka = jumlah laporan, cincin = komposisi</span>
          </li>
        )}
      </ul>
      {provinces === 'density' && (
        <div className="mt-3 border-t border-line pt-2.5">
          <p className="text-xs font-semibold text-ink">Laporan per provinsi</p>
          <div className="mt-1.5 flex">
            {DENSITY_BINS.map((b) => (
              <span key={b.min} className="flex-1 text-center">
                <span className="block h-2.5 border-r border-ivory last:border-r-0" style={{ background: b.color }} />
                <span className="tnum mt-0.5 block text-[0.625rem] text-ink-faint">{b.max === Infinity ? `${b.min}+` : b.min === b.max ? b.min : `${b.min}–${b.max}`}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      {!compact && (
        <>
          <Link to="/tentang#metodologi" className="mt-2.5 block text-2xs font-semibold text-emerald-deep underline-offset-2 hover:underline">
            Bagaimana tingkat dan status ditentukan?
          </Link>
          {provinces !== 'off' && <p className="mt-1.5 text-[0.625rem] leading-snug text-ink-faint">{BOUNDARY_SOURCE}. Pemekaran Papua 2022 belum tercakup.</p>}
        </>
      )}
    </div>
  )
}
