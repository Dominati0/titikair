import { useEffect, useRef, useState } from 'react'
import { Plus, Minus, Maximize2, ScanSearch, Layers, ListTree, Check } from 'lucide-react'
import { BASEMAPS, OVERLAYS } from './basemaps'

function Ctl({ label, onClick, children, pressed, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`grid h-10 w-10 place-items-center text-ink-soft transition-colors hover:bg-ink/[.07] hover:text-ink disabled:opacity-40 lg:h-9 lg:w-9 ${pressed ? '!bg-aqua/15 !text-aqua' : ''}`}
    >
      {children}
    </button>
  )
}

const group = 'flex flex-col divide-y divide-line overflow-hidden rounded-md border border-line bg-ivory/95 shadow-float'

export default function MapControls({ map, onReset, onFit, canFit, basemap, setBasemap, overlays, setOverlays, legendOpen, setLegendOpen, symbology, setSymbology, provinces, setProvinces }) {
  const [layersOpen, setLayersOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!layersOpen) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setLayersOpen(false) }
    const esc = (e) => e.key === 'Escape' && setLayersOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [layersOpen])
  const toggleOverlay = (k) => setOverlays(overlays.includes(k) ? overlays.filter((x) => x !== k) : [...overlays, k])

  return (
    <div className="flex flex-col items-end gap-2">
      <div className={group}>
        <Ctl label="Perbesar" onClick={() => map?.zoomIn()}><Plus className="h-4 w-4" /></Ctl>
        <Ctl label="Perkecil" onClick={() => map?.zoomOut()}><Minus className="h-4 w-4" /></Ctl>
      </div>
      <div className={group}>
        <Ctl label="Tampilkan seluruh Indonesia" onClick={onReset}><Maximize2 className="h-4 w-4" /></Ctl>
        <Ctl label="Sesuaikan ke hasil filter" onClick={onFit} disabled={!canFit}><ScanSearch className="h-4 w-4" /></Ctl>
        <Ctl label="Legenda" onClick={() => setLegendOpen(!legendOpen)} pressed={legendOpen}><ListTree className="h-4 w-4" /></Ctl>
      </div>
      <div className="relative" ref={ref}>
        <div className={group}>
          <Ctl label="Lapisan peta" onClick={() => setLayersOpen((o) => !o)} pressed={layersOpen}><Layers className="h-4 w-4" /></Ctl>
        </div>
        {layersOpen && (
          <div className="absolute right-12 top-0 w-72 max-h-[70vh] overflow-y-auto origin-top-right animate-drop-in overflow-hidden rounded-md border border-line bg-ivory/95 shadow-panel lg:right-11">
            {setSymbology && (
              <div className="border-b border-line p-3" role="radiogroup" aria-label="Simbol penanda">
                <p className="px-1 pb-2 text-xs font-medium text-ink-faint">Penanda menurut</p>
                <div className="grid grid-cols-2 overflow-hidden rounded border border-line">
                  {[['severity', 'Tingkat keparahan'], ['status', 'Status laporan']].map(([k, l]) => (
                    <button key={k} type="button" role="radio" aria-checked={symbology === k} onClick={() => setSymbology(k)} className={`px-2 py-2 text-xs font-medium first:border-r first:border-line ${symbology === k ? 'bg-forest text-onaccent' : 'text-ink hover:bg-ink/[.05]'}`}>{l}</button>
                  ))}
                </div>
              </div>
            )}
            {setProvinces && (
              <div className="border-b border-line p-3" role="radiogroup" aria-label="Batas provinsi">
                <p className="px-1 pb-2 text-xs font-medium text-ink-faint">Batas provinsi</p>
                <div className="grid grid-cols-3 overflow-hidden rounded border border-line">
                  {[['off', 'Mati'], ['outline', 'Garis'], ['density', 'Kepadatan']].map(([k, l]) => (
                    <button key={k} type="button" role="radio" aria-checked={provinces === k} onClick={() => setProvinces(k)} className={`border-l border-line px-2 py-2 text-xs font-medium first:border-l-0 ${provinces === k ? 'bg-forest text-onaccent' : 'text-ink hover:bg-ink/[.05]'}`}>{l}</button>
                  ))}
                </div>
                <p className="mt-1.5 px-1 text-[0.6875rem] leading-snug text-ink-faint">Kepadatan mewarnai provinsi menurut jumlah laporan dalam filter. Klik provinsi untuk menyaring.</p>
              </div>
            )}
            <div className="p-3" role="radiogroup" aria-label="Peta dasar">
              <p className="px-1 pb-2 text-xs font-medium text-ink-faint">Peta dasar</p>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(BASEMAPS).map(([k, b]) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={basemap === k}
                    onClick={() => setBasemap(k)}
                    className={`rounded border px-2.5 py-2 text-left transition-colors ${basemap === k ? 'border-aqua/60 bg-aqua/10' : 'border-line hover:border-ink/25'}`}
                  >
                    <span className={`block text-xs font-medium ${basemap === k ? 'text-aqua' : 'text-ink'}`}>{b.label}</span>
                    <span className="mt-0.5 block text-[0.6875rem] leading-tight text-ink-faint">{b.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="border-t border-line p-3" role="group" aria-label="Lapisan geografis">
              <p className="px-1 pb-1 text-xs font-medium text-ink-faint">Lapisan geografis</p>
              {Object.entries(OVERLAYS).map(([k, o]) => {
                const available = !o.onlyOn || o.onlyOn.includes(basemap)
                const on = overlays.includes(k)
                return (
                  <button key={k} type="button" role="switch" aria-checked={on} disabled={!available} onClick={() => toggleOverlay(k)} className="flex w-full items-center justify-between rounded px-1 py-2 text-left text-sm text-ink hover:bg-ink/[.04] disabled:cursor-not-allowed disabled:opacity-40">
                    <span>
                      {o.label}
                      {!available && <span className="block text-[0.6875rem] text-ink-faint">Tidak tersedia di peta {BASEMAPS[basemap].label.toLowerCase()}</span>}
                    </span>
                    <span className={`relative h-5 w-9 rounded-full transition-colors ${on && available ? 'bg-aqua' : 'bg-ink/15'}`} aria-hidden>
                      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${on && available ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="flex items-center gap-1.5 border-t border-line px-4 py-2.5 text-[0.6875rem] text-ink-faint"><Check className="h-3 w-3" aria-hidden /> Penanda dan filter tetap sama di semua lapisan</p>
          </div>
        )}
      </div>
    </div>
  )
}
