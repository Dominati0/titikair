import { PARAMETERS, assess, populationBand } from '../../lib/assessment'
import { SEVERITY } from '../../lib/constants'
import { SeverityBadge } from '../../components/ui/Badge'

// Editor enam parameter penilaian + penetapan tingkat oleh admin.
export default function AssessmentEditor({ assessment, population, severity, onChange, onSeverity }) {
  const full = { ...assessment, population: populationBand(population) }
  const { score, level } = assess(full)
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        {PARAMETERS.map((p) => (
          <label key={p.key} className="block">
            <span className="mb-1 block text-xs font-semibold text-ink">{p.label}</span>
            {p.derived ? (
              <span className="field block bg-ink/[.03] text-ink-soft">{p.options[full.population]} <span className="text-2xs">(otomatis)</span></span>
            ) : (
              <select className="field" value={assessment[p.key]} onChange={(e) => onChange({ ...assessment, [p.key]: Number(e.target.value) })}>
                {p.options.map((o, i) => <option key={o} value={i}>{i}. {o}</option>)}
              </select>
            )}
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-sm bg-ink/[.04] px-3 py-3 text-xs">
        <span>Hasil kerangka: <strong className="tnum">{score}</strong>/18</span>
        <SeverityBadge severity={level} size="sm" />
        <label className="ml-auto flex items-center gap-2 font-semibold">
          Tingkat ditetapkan
          <select className="field w-auto py-1.5 text-xs" value={severity} onChange={(e) => onSeverity(e.target.value)}>
            {Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        {severity !== level && <p className="w-full text-2xs text-[#7A5310]">Tingkat yang ditetapkan berbeda dari hasil kerangka. Tuliskan alasannya di catatan.</p>}
      </div>
    </div>
  )
}
