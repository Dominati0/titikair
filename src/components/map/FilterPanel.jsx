import { Search, RotateCcw, X, ChevronDown } from 'lucide-react'
import { CAUSES, PROVINCES, SEVERITY, SEVERITY_ORDER, STATUS, WATER_SOURCES } from '../../lib/constants'
import { countActiveFilters, filterRecords, regenciesFor } from '../../lib/selectors'
import SeverityGlyph from '../ui/SeverityGlyph'
import { REGIONS } from '../../lib/geo'

function toggle(list, v) { return list.includes(v) ? list.filter((x) => x !== v) : [...list, v] }

function Group({ title, hint, children }) {
  return (
    <fieldset className="border-t border-line px-4 py-4 first:border-t-0">
      <legend className="sr-only">{title}</legend>
      <p className="text-sm font-medium text-ink" aria-hidden>{title}</p>
      {hint && <p className="mt-0.5 text-xs leading-snug text-ink-faint">{hint}</p>}
      <div className="mt-2.5">{children}</div>
    </fieldset>
  )
}

// Tombol pilihan dengan jumlah hasil bila pilihan itu dipakai (dengan filter lain tetap berlaku).
function Chip({ on, onClick, count, children }) {
  return (
    <button type="button" className={`chip min-h-9 ${count === 0 && !on ? 'border-dashed text-ink-faint' : ''}`} aria-pressed={on} onClick={onClick}>
      {children}
      <span className={`tnum text-2xs ${on ? 'opacity-80' : 'text-ink-faint'}`}>{count}</span>
    </button>
  )
}

const QUALITY = ['Jernih', 'Sedikit keruh', 'Keruh atau berbau', 'Tercemar']
const DISTANCE = ['< 100 m', '100–500 m', '500 m–2 km', '> 2 km']
const STATUS_KEYS = ['pending', 'under_review', 'verified', 'assistance_planning', 'completed', 'rejected']

export default function FilterPanel({ filters, setFilters, records, onReset, hideSearch = false, resultCount, onApply }) {
  const active = countActiveFilters(filters)
  // Semua provinsi tetap bisa dipilih (juga yang belum punya laporan), dibatasi kawasan bila dipilih.
  const provinces = PROVINCES.filter((p) => !filters.region || REGIONS[filters.region].provinces.includes(p))
  const provCount = (p) => records.filter((r) => r.province === p && r.verificationStatus !== 'rejected').length
  const regencies = regenciesFor(records, filters.province)
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }))
  // Jumlah hasil bila satu nilai dipilih sendirian di kelompoknya.
  const facet = (key, value) => filterRecords(records, { ...filters, [key]: [value] }).length
  const advancedActive = (filters.sources?.length || 0) + (filters.qualities?.length || 0) + (filters.distances?.length || 0) + filters.causes.length

  return (
    <div className="flex min-h-full flex-col">
      {!hideSearch && <div className="px-4 pb-4 pt-4">
        <label htmlFor="cari-lokasi" className="sr-only">Cari lokasi</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input id="cari-lokasi" type="search" value={filters.query} onChange={(e) => set({ query: e.target.value })} placeholder="Cari desa, kabupaten, atau nomor" className="field pl-9 pr-8" autoComplete="off" />
          {filters.query && (
            <button onClick={() => set({ query: '' })} className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-ink-faint hover:bg-ink/5" aria-label="Hapus pencarian"><X className="h-3.5 w-3.5" /></button>
          )}
        </div>
      </div>}

      <div className="flex-1">
        <Group title="Wilayah">
          <div className="mb-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Kawasan">
            {Object.entries(REGIONS).map(([k, r]) => (
              <Chip key={k} on={filters.region === k} count={filterRecords(records, { ...filters, region: k, province: '', regency: '' }).length} onClick={() => set({ region: filters.region === k ? '' : k, province: '', regency: '' })}>{r.label}</Chip>
            ))}
          </div>
          <div className="space-y-2">
            <label className="sr-only" htmlFor="f-prov">Provinsi</label>
            <select id="f-prov" className="field" value={filters.province} onChange={(e) => set({ province: e.target.value, regency: '' })}>
              <option value="">Semua provinsi</option>
              {provinces.map((p) => <option key={p} value={p}>{p} ({provCount(p)})</option>)}
            </select>
            {filters.province && (
              <>
                <label className="sr-only" htmlFor="f-reg">Kabupaten/kota</label>
                <select id="f-reg" className="field" value={filters.regency} onChange={(e) => set({ regency: e.target.value })}>
                  <option value="">Semua kabupaten/kota</option>
                  {regencies.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </>
            )}
          </div>
        </Group>

        <Group title="Status laporan" hint="Sampai mana laporan diproses. Laporan ditolak disembunyikan kecuali dipilih.">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_KEYS.map((k) => (
              <Chip key={k} on={filters.statuses.includes(k)} count={facet('statuses', k)} onClick={() => set({ statuses: toggle(filters.statuses, k) })}>
                <span className="h-2 w-2 rounded-full" style={{ background: STATUS[k].dot }} aria-hidden />{STATUS[k].label}
              </Chip>
            ))}
          </div>
        </Group>

        <Group title="Tingkat keparahan" hint="Ditetapkan admin saat verifikasi. Laporan yang belum diperiksa ditandai abu-abu.">
          <div className="flex flex-wrap gap-1.5">
            {[...SEVERITY_ORDER, 'pending'].map((k) => (
              <Chip key={k} on={filters.severities.includes(k)} count={facet('severities', k)} onClick={() => set({ severities: toggle(filters.severities, k) })}>
                <SeverityGlyph kind={k} size={12} />
                {k === 'pending' ? 'Belum terverifikasi' : SEVERITY[k].label}
              </Chip>
            ))}
          </div>
        </Group>

        <details className="group border-t border-line" open={advancedActive > 0}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium text-ink hover:bg-ink/[.03] [&::-webkit-details-marker]:hidden">
            <span>Filter lainnya{advancedActive ? <span className="ml-1.5 text-xs text-ink-faint">({advancedActive} aktif)</span> : <span className="ml-1.5 text-xs font-normal text-ink-faint">sumber, kualitas, jarak, penyebab</span>}</span>
            <ChevronDown className="h-4 w-4 text-ink-faint transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <Group title="Sumber air">
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(WATER_SOURCES).filter(([k]) => records.some((r) => r.waterSource === k)).map(([k, label]) => (
                <Chip key={k} on={(filters.sources || []).includes(k)} count={facet('sources', k)} onClick={() => set({ sources: toggle(filters.sources || [], k) })}>{label}</Chip>
              ))}
            </div>
          </Group>
          <Group title="Kualitas air" hint="Seperti dilaporkan warga.">
            <div className="flex flex-wrap gap-1.5">
              {QUALITY.map((label, i) => (
                <Chip key={i} on={(filters.qualities || []).includes(i)} count={facet('qualities', i)} onClick={() => set({ qualities: toggle(filters.qualities || [], i) })}>{label}</Chip>
              ))}
            </div>
          </Group>
          <Group title="Jarak ke sumber air">
            <div className="flex flex-wrap gap-1.5">
              {DISTANCE.map((label, i) => (
                <Chip key={i} on={(filters.distances || []).includes(i)} count={facet('distances', i)} onClick={() => set({ distances: toggle(filters.distances || [], i) })}>{label}</Chip>
              ))}
            </div>
          </Group>
          <Group title="Penyebab kelangkaan">
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(CAUSES).filter(([k]) => records.some((r) => r.primaryCause === k)).map(([k, label]) => (
                <Chip key={k} on={filters.causes.includes(k)} count={facet('causes', k)} onClick={() => set({ causes: toggle(filters.causes, k) })}>{label}</Chip>
              ))}
            </div>
          </Group>
        </details>
      </div>

      <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-line bg-paper px-4 py-3">
        <button type="button" onClick={onReset} disabled={!active} className="inline-flex min-h-9 items-center gap-1.5 text-sm text-ink-soft hover:text-ink disabled:opacity-40">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Atur ulang{active ? ` (${active})` : ''}
        </button>
        {onApply ? (
          <button type="button" onClick={onApply} className="inline-flex min-h-10 items-center rounded bg-forest px-4 text-sm font-medium text-onaccent hover:bg-aqua-soft">
            Tampilkan {resultCount} lokasi
          </button>
        ) : (
          <span className="tnum text-sm text-ink-soft" aria-live="polite">{resultCount} lokasi cocok</span>
        )}
      </div>
    </div>
  )
}
