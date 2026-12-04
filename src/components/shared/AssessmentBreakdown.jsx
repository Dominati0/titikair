import { PARAMETERS, MAX_SCORE, assess } from '../../lib/assessment'
import { SEVERITY } from '../../lib/constants'
import DropGauge from '../ui/DropGauge'
import SeverityGlyph from '../ui/SeverityGlyph'

// Rincian enam parameter kerangka penilaian. Setiap parameter digambar sebagai meter 3 segmen.
export default function AssessmentBreakdown({ assessment, dense = false }) {
  const { score, level, critical } = assess(assessment)
  const color = SEVERITY[level].color
  return (
    <div>
      <div className="mb-4 flex items-center gap-4">
        <DropGauge score={score} max={MAX_SCORE} level={level} size={dense ? 52 : 64} />
        <div>
          <p className="text-xs text-ink-faint">Skor kondisi</p>
          <p className="mt-0.5 text-2xl font-semibold leading-none tracking-tight text-ink">
            <span className="tnum">{score}</span>
            <span className="text-sm font-normal text-ink-faint"> / {MAX_SCORE}</span>
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft"><SeverityGlyph kind={level} size={12} />Tingkat {SEVERITY[level].label.toLowerCase()}</p>
        </div>
      </div>
      <ul className={dense ? 'space-y-2' : 'space-y-2.5'}>
        {PARAMETERS.map((p) => {
          const v = Number(assessment?.[p.key]) || 0
          return (
            <li key={p.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">{p.label}</p>
                {!dense && <p className="truncate text-2xs text-ink-faint">{p.options[v]}</p>}
              </div>
              <div className="flex gap-[2px]" role="img" aria-label={`${p.label}: ${v} dari 3, ${p.options[v]}`}>
                {[1, 2, 3].map((i) => (
                  <span key={i} className="h-2 w-5 first:rounded-l-full last:rounded-r-full" style={{ background: i <= v ? color : 'rgb(var(--line) / .14)' }} />
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      {critical && (
        <p className="mt-3 rounded-sm bg-sev-high/[.07] px-2.5 py-2 text-2xs leading-relaxed text-ink-soft">
          Aturan kritis berlaku: tidak ada sumber layak atau air tercemar, sehingga tingkat minimal Sedang.
        </p>
      )}
    </div>
  )
}
