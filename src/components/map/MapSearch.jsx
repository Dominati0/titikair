import { forwardRef, useId, useMemo, useState } from 'react'
import { Search, X, MapPin, Landmark, Building2 } from 'lucide-react'
import { PROVINCES } from '../../lib/constants'
import { symbolOf } from '../../lib/markerShapes'
import SeverityGlyph from '../ui/SeverityGlyph'

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// Kotak pencarian dengan saran: provinsi, kabupaten/kota, dan laporan.
// Memilih saran langsung menyaring/menyorot; Enter tanpa memilih saran = cari teks bebas.
const MapSearch = forwardRef(function MapSearch({ value, onChange, records, onPickRecord, onPickProvince, onPickRegency, symbology, className = '' }, ref) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const q = norm(value).trim()
  const items = useMemo(() => {
    if (q.length < 2) return []
    const count = (pred) => records.filter(pred).length
    const prov = PROVINCES.filter((p) => norm(p).includes(q)).slice(0, 3).map((p) => ({ type: 'province', key: `p:${p}`, label: p, sub: `Provinsi, ${count((r) => r.province === p)} laporan`, value: p }))
    const regs = [...new Set(records.filter((r) => norm(r.regency).includes(q)).map((r) => `${r.regency}|${r.province}`))].slice(0, 3).map((k) => {
      const [reg, p] = k.split('|')
      return { type: 'regency', key: `k:${k}`, label: reg, sub: `${p}, ${count((r) => r.regency === reg && r.province === p)} laporan`, value: { regency: reg, province: p } }
    })
    const recs = records.filter((r) => norm(`${r.name} ${r.id}`).includes(q)).slice(0, 5).map((r) => ({ type: 'record', key: `r:${r.id}`, label: r.name, sub: `${r.id}, ${r.regency}`, value: r }))
    return [...prov, ...regs, ...recs]
  }, [q, records])

  const pick = (it) => {
    if (!it) return
    if (it.type === 'province') onPickProvince(it.value)
    else if (it.type === 'regency') onPickRegency(it.value)
    else onPickRecord(it.value)
    setOpen(false)
    setActive(-1)
  }
  const onKey = (e) => {
    if (!items.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % items.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)) }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(items[active]) }
    else if (e.key === 'Escape') { setOpen(false); setActive(-1) }
  }
  const Icon = { province: Landmark, regency: Building2, record: MapPin }
  const show = open && items.length > 0

  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
      <label htmlFor="cari-lokasi" className="sr-only">Cari provinsi, kabupaten, desa, atau nomor laporan</label>
      <input
        id="cari-lokasi"
        ref={ref}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKey}
        placeholder="Cari provinsi, kabupaten, atau desa"
        className="h-11 w-full rounded-md border border-line bg-ivory/95 pl-10 pr-16 text-sm text-ink shadow-float placeholder:text-ink-faint focus:border-aqua/60 focus:outline-none focus:ring-2 focus:ring-aqua/20"
      />
      {value ? (
        <button type="button" onClick={() => onChange('')} className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded text-ink-faint hover:bg-ink/10 hover:text-ink" aria-label="Hapus pencarian"><X className="h-4 w-4" /></button>
      ) : (
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-[0.6875rem] text-ink-faint lg:block">/</kbd>
      )}
      {show && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-12 z-20 max-h-80 overflow-y-auto rounded-md border border-line bg-ivory py-1 shadow-panel">
          {items.map((it, i) => {
            const I = Icon[it.type]
            return (
              <li
                key={it.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => { e.preventDefault(); pick(it) }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${i === active ? 'bg-ink/[.06]' : ''}`}
              >
                {it.type === 'record' ? <SeverityGlyph kind={symbolOf(it.value, symbology)} size={16} /> : <I className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />}
                <span className="min-w-0">
                  <span className="block truncate text-sm text-ink">{it.label}</span>
                  <span className="block truncate text-xs text-ink-faint">{it.sub}</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
})

export default MapSearch
