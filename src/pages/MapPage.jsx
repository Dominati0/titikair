import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import L from 'leaflet'
import { SlidersHorizontal, List, X, MapPinOff, Megaphone } from 'lucide-react'
import { useData } from '../store/DataContext'
import IncidentMap, { markerKind, symbolOf } from '../components/map/IncidentMap'
import MapSearch from '../components/map/MapSearch'
import { REGIONS, loadProvinces, boundsOf } from '../lib/geo'
import Button from '../components/ui/Button'
import MapControls from '../components/map/MapControls'
import MapLegend from '../components/map/MapLegend'
import FilterPanel from '../components/map/FilterPanel'
import { DEFAULT_OVERLAYS } from '../components/map/basemaps'
import DetailPanel from '../components/map/DetailPanel'
import SeverityGlyph from '../components/ui/SeverityGlyph'
import EmptyState from '../components/ui/EmptyState'
import { SampleTag } from '../components/ui/Badge'
import { EMPTY_FILTERS, countActiveFilters, filterRecords, getStats, isVerified } from '../lib/selectors'
import { STATUS, INDONESIA_BOUNDS, SEVERITY, CAUSES, WATER_SOURCES } from '../lib/constants'
import { fmtNumber } from '../lib/format'
import { priorityIndex } from '../lib/assessment'

const PANEL_W = 400
const SEV_RANK = { high: 0, medium: 1, low: 2 }

function filtersFromParams(p) {
  const list = (k) => (p.get(k) ? p.get(k).split(',').filter(Boolean) : [])
  return { ...EMPTY_FILTERS, query: p.get('q') || '', region: p.get('kawasan') || '', province: p.get('provinsi') || '', severities: list('tingkat'), causes: list('penyebab'), statuses: list('status') }
}

function useIsDesktop() {
  const q = '(min-width: 1024px)'
  const [v, setV] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setV(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return v
}

export default function MapPage() {
  const { locations, initiatives } = useData()
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState(() => filtersFromParams(params))
  const [map, setMap] = useState(null)
  const [basemap, setBasemap] = useState('light')
  const [overlays, setOverlays] = useState(DEFAULT_OVERLAYS)
  const [symbology, setSymbology] = useState(() => (params.get('simbol') === 'status' ? 'status' : 'severity'))
  const [provinceMode, setProvinceMode] = useState('outline')
  const [geo, setGeo] = useState(null)
  useEffect(() => { loadProvinces().then(setGeo, () => setGeo(null)) }, [])
  const searchRef = useRef(null)
  const [legendOpen, setLegendOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  const [tab, setTab] = useState('filter')
  const [drawer, setDrawer] = useState(false)
  const isDesktop = useIsDesktop()
  const selectedId = params.get('lokasi')

  const filtered = useMemo(() => {
    return filterRecords(locations, filters).sort((a, b) => {
      const va = isVerified(a) ? 0 : 1
      const vb = isVerified(b) ? 0 : 1
      return va - vb || SEV_RANK[a.severity] - SEV_RANK[b.severity] || priorityIndex(b) - priorityIndex(a)
    })
  }, [locations, filters])
  const stats = useMemo(() => getStats(filtered), [filtered])
  const selected = filtered.find((r) => r.id === selectedId) || null
  const selectedIdx = selected ? filtered.indexOf(selected) : -1
  const kindCounts = useMemo(() => filtered.reduce((m, r) => { const k = symbolOf(r, symbology); m[k] = (m[k] || 0) + 1; return m }, {}), [filtered, symbology])
  // Untuk koroplet: hasil filter tanpa batasan wilayah, supaya provinsi lain tetap memberi konteks.
  const geoContext = useMemo(() => filterRecords(locations, { ...filters, region: '', province: '', regency: '' }), [locations, filters])
  const searchable = useMemo(() => locations.filter((r) => r.verificationStatus !== 'rejected'), [locations])
  const highlight = filters.province ? [filters.province] : filters.region ? REGIONS[filters.region].provinces : []
  const activeCount = countActiveFilters(filters)

  const select = useCallback(
    (id) => {
      const next = new URLSearchParams(params)
      if (id) next.set('lokasi', id)
      else next.delete('lokasi')
      setParams(next, { replace: true })
      if (id && !isDesktop) setDrawer(false)
    },
    [params, setParams, isDesktop],
  )

  useEffect(() => { if (selectedId) setDrawer(false) }, [selectedId])

  // Bila lokasi yang dipilih tersaring keluar, panel ditutup agar penanda dan detail selalu sesuai.
  useEffect(() => {
    if (selectedId && locations.some((r) => r.id === selectedId) && !selected) select(null)
  }, [selectedId, selected, locations, select])

  const padding = useCallback(
    (panelOpen) => (isDesktop ? { paddingTopLeft: [48, 48], paddingBottomRight: [panelOpen ? PANEL_W + 48 : 72, 48] } : { paddingTopLeft: [32, 72], paddingBottomRight: [32, panelOpen ? 320 : 40] }),
    [isDesktop],
  )

  const fitTo = useCallback(
    (rows) => {
      if (!map || !rows.length) return
      if (rows.length === 1) return focus(rows[0])
      const b = L.latLngBounds(rows.map((r) => [r.latitude, r.longitude]))
      map.flyToBounds(b, { ...padding(!!selected), maxZoom: 9, duration: 0.7 })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map, padding, selected],
  )

  // Geser pusat peta supaya penanda tidak tertutup panel detail.
  const focus = useCallback(
    (r) => {
      if (!map || !r) return
      const z = Math.round(Math.max(map.getZoom(), 8))
      const pt = map.project([r.latitude, r.longitude], z)
      const offset = isDesktop ? L.point(PANEL_W / 2, 0) : L.point(0, Math.min(window.innerHeight * 0.3, 240))
      map.flyTo(map.unproject(pt.add(offset), z), z, { duration: 0.6 })
    },
    [map, isDesktop],
  )

  const resetView = useCallback(() => map?.flyToBounds([[INDONESIA_BOUNDS.south, INDONESIA_BOUNDS.west], [INDONESIA_BOUNDS.north, INDONESIA_BOUNDS.east]], { padding: [4, 4], duration: 0.6 }), [map])

  // Bingkai awal: lokasi dari URL bila ada, jika tidak seluruh Indonesia.
  const didInit = useRef(false)
  useEffect(() => {
    if (!map || didInit.current) return
    didInit.current = true
    if (selected) focus(selected)
    else if (activeCount) fitTo(filtered)
    // Desktop: seluruh Indonesia. Ponsel: sebaran laporan (seluruh Indonesia terlalu kecil di layar sempit).
    else if (isDesktop) map.fitBounds([[INDONESIA_BOUNDS.south, INDONESIA_BOUNDS.west], [INDONESIA_BOUNDS.north, INDONESIA_BOUNDS.east]], { padding: [4, 4] })
    else if (filtered.length) map.fitBounds(L.latLngBounds(filtered.map((r) => [r.latitude, r.longitude])), { paddingTopLeft: [16, 120], paddingBottomRight: [16, 24], maxZoom: 6 })
  }, [map, selected, focus, fitTo, filtered, activeCount, isDesktop])

  // Perubahan filter: bingkai ulang ke hasil.
  const filterKey = JSON.stringify(filters)
  const lastKey = useRef(filterKey)
  useEffect(() => {
    if (lastKey.current === filterKey) return
    lastKey.current = filterKey
    const area = !filters.regency && (filters.province || filters.region) && geo ? boundsOf(geo, highlight) : null
    const t = setTimeout(() => {
      if (area && map) map.flyToBounds(area, { ...padding(!!selected), maxZoom: 9, duration: 0.7 })
      else if (filtered.length) fitTo(filtered)
    }, filters.query ? 350 : 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  const onMarker = (id) => {
    select(id)
    const r = filtered.find((x) => x.id === id)
    if (r) focus(r)
  }

  useEffect(() => {
    const onSlash = (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); searchRef.current?.focus() }
    }
    document.addEventListener('keydown', onSlash)
    return () => document.removeEventListener('keydown', onSlash)
  }, [])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && selectedId && !drawer) select(null) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [selectedId, select, drawer])

  // Leaflet perlu menghitung ulang ukuran saat tata letak berubah.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!map) return
      map.invalidateSize()
      // Ukuran akhir peta baru diketahui setelah tata letak selesai: bingkai ulang tampilan awal.
      if (isDesktop && !selectedId && !activeCount) map.fitBounds([[INDONESIA_BOUNDS.south, INDONESIA_BOUNDS.west], [INDONESIA_BOUNDS.north, INDONESIA_BOUNDS.east]], { padding: [4, 4], animate: false })
    }, 300)
    return () => clearTimeout(t)
  }, [map, isDesktop]) // eslint-disable-line react-hooks/exhaustive-deps

  const step = (d) => {
    if (selectedIdx < 0) return
    const r = filtered[(selectedIdx + d + filtered.length) % filtered.length]
    select(r.id)
    focus(r)
  }
  const resetFilters = () => setFilters(EMPTY_FILTERS)
  const QUAL = ['Jernih', 'Sedikit keruh', 'Keruh atau berbau', 'Tercemar']
  const DIST = ['< 100 m', '100–500 m', '500 m–2 km', '> 2 km']
  const drop = (k, v) => () => setFilters((f) => ({ ...f, [k]: f[k].filter((x) => x !== v) }))
  // Filter aktif sebagai label yang bisa dihapus satu per satu, langsung di atas peta.
  const activeChips = [
    filters.region && { key: 'g', label: REGIONS[filters.region].label, clear: () => setFilters((f) => ({ ...f, region: '' })) },
    filters.province && { key: 'p', label: filters.province, clear: () => setFilters((f) => ({ ...f, province: '', regency: '' })) },
    filters.regency && { key: 'r', label: filters.regency, clear: () => setFilters((f) => ({ ...f, regency: '' })) },
    ...filters.statuses.map((v) => ({ key: `s${v}`, label: STATUS[v].label, clear: drop('statuses', v) })),
    ...filters.severities.map((v) => ({ key: `v${v}`, label: v === 'pending' ? 'Belum terverifikasi' : `Tingkat ${SEVERITY[v].label.toLowerCase()}`, clear: drop('severities', v) })),
    ...(filters.sources || []).map((v) => ({ key: `w${v}`, label: WATER_SOURCES[v], clear: drop('sources', v) })),
    ...(filters.qualities || []).map((v) => ({ key: `q${v}`, label: QUAL[v], clear: drop('qualities', v) })),
    ...(filters.distances || []).map((v) => ({ key: `d${v}`, label: DIST[v], clear: drop('distances', v) })),
    ...filters.causes.map((v) => ({ key: `c${v}`, label: CAUSES[v], clear: drop('causes', v) })),
  ].filter(Boolean)

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line px-4 pb-0 pt-4">
        <div className="flex items-start justify-between">
          <div>
            {isDesktop ? <h1 className="font-sans text-lg font-semibold leading-tight">Peta krisis air</h1> : <h2 className="font-sans text-lg font-semibold leading-tight">Filter dan daftar</h2>}
            <p className="mt-0.5 text-xs text-ink-faint">{fmtNumber(locations.length)} laporan di {new Set(locations.map((r) => r.province)).size} provinsi</p>
          </div>
          {!isDesktop && (
            <button onClick={() => setDrawer(false)} className="grid h-9 w-9 place-items-center rounded hover:bg-ink/5" aria-label="Tutup panel"><X className="h-4 w-4" /></button>
          )}
        </div>
        <div className="mt-3 flex gap-5" role="tablist" aria-label="Panel peta">
          {[['filter', `Filter${activeCount ? ` (${activeCount})` : ''}`], ['daftar', `Daftar (${filtered.length})`]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-2.5 text-sm font-semibold transition-colors ${tab === k ? 'border-aqua text-aqua' : 'border-transparent text-ink-faint hover:text-ink'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto" role="tabpanel">
        {tab === 'filter' ? (
          <FilterPanel filters={filters} setFilters={setFilters} records={locations} onReset={resetFilters} hideSearch resultCount={filtered.length} onApply={isDesktop ? undefined : () => setDrawer(false)} />
        ) : filtered.length ? (
          <ul className="divide-y divide-line">
            {filtered.map((r) => {
              const kind = markerKind(r)
              const active = r.id === selectedId
              return (
                <li key={r.id}>
                  <button onClick={() => onMarker(r.id)} aria-current={active || undefined} className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${active ? 'bg-aqua/10' : 'hover:bg-ink/[.03]'}`}>
                    <SeverityGlyph kind={kind} size={18} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{r.name}</span>
                      <span className="block truncate text-xs text-ink-faint">{r.regency}, {r.province}</span>
                    </span>
                    <span className="text-right">
                      <span className="tnum block text-xs font-semibold text-ink">{fmtNumber(r.affectedPopulation)}</span>
                      <span className="block text-2xs text-ink-faint">{kind === 'pending' ? STATUS[r.verificationStatus].label : SEVERITY[kind].label}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState icon={MapPinOff} title="Tidak ada lokasi yang cocok" compact action={<button onClick={resetFilters} className="text-xs font-semibold text-emerald-deep hover:underline">Atur ulang filter</button>}>
            Coba hapus beberapa filter atau ubah kata pencarian.
          </EmptyState>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex h-[calc(100dvh-8rem)] overflow-hidden lg:h-[calc(100dvh-4rem)]">
      {isDesktop ? (
        <aside className="flex w-[340px] shrink-0 flex-col border-r border-line bg-paper" aria-label="Filter dan daftar lokasi">
          <div className="min-h-0 flex-1">{sidebar}</div>
          {/* Ruang untuk lencana hosting di pojok kiri bawah agar tidak menutupi tombol filter */}
          <div className="h-14 shrink-0 border-t border-line" aria-hidden />
        </aside>
      ) : (
        drawer && (
          <div className="fixed inset-0 z-[1100]">
            <div className="absolute inset-0 animate-fade-in bg-navy/40" onClick={() => setDrawer(false)} aria-hidden />
            <aside className="absolute inset-y-0 left-0 w-[88%] max-w-[360px] animate-slide-in bg-paper shadow-panel" aria-label="Filter dan daftar lokasi">{sidebar}</aside>
          </div>
        )
      )}

      <section className="relative flex min-w-0 flex-1 flex-col" aria-label="Peta interaktif">
        {!isDesktop && <h1 className="sr-only">Peta krisis air</h1>}
        {/* Ringkasan hasil saat ini */}
        <div className="flex items-center gap-x-6 gap-y-1 border-b border-line bg-paper px-4 py-2.5 text-xs sm:px-5">
          <p id="ringkasan-peta" className="shrink-0" aria-live="polite">
            <span className="tnum text-base font-semibold text-ink">{fmtNumber(filtered.length)}</span>
            <span className="ml-1 text-ink-faint">dari {fmtNumber(locations.length)} lokasi</span>
          </p>
          <p className="shrink-0"><span className="tnum text-base font-semibold text-ink">{stats.awaiting}</span><span className="ml-1 text-ink-faint">belum terverifikasi</span></p>
          <p className="hidden shrink-0 md:block"><span className="tnum text-base font-semibold text-ink">{stats.high}</span><span className="ml-1 text-ink-faint">tingkat tinggi</span></p>
          <p className="hidden shrink-0 xl:block"><span className="tnum text-base font-semibold text-ink">{fmtNumber(stats.affected)}</span><span className="ml-1 text-ink-faint">warga terdampak (terverifikasi)</span></p>
          <SampleTag className="ml-auto shrink-0" />
        </div>

        <div className="relative flex-1 [view-transition-name:ta-map]">
          <IncidentMap records={filtered} selectedId={selectedId} onSelect={onMarker} onReady={setMap} basemap={basemap} overlays={overlays} symbology={symbology} provinces={provinceMode} provinceRecords={geoContext} highlightProvinces={highlight} onProvinceClick={(p) => setFilters((f) => ({ ...f, region: '', province: f.province === p ? '' : p, regency: '' }))} scale className="absolute inset-0" noticeClassName={isDesktop ? 'left-4 top-20' : 'left-3 right-14 top-16'} />

          {/* Bilah pencarian melayang */}
          <div className="absolute left-3 right-3 top-3 z-[600] flex gap-2 lg:left-4 lg:right-auto lg:top-4 lg:w-[400px]">
            <MapSearch
              ref={searchRef}
              className="flex-1"
              value={filters.query}
              onChange={(v) => setFilters((f) => ({ ...f, query: v }))}
              records={searchable}
              symbology={symbology}
              onPickProvince={(p) => setFilters((f) => ({ ...f, query: '', region: '', province: p, regency: '' }))}
              onPickRegency={({ province, regency }) => setFilters((f) => ({ ...f, query: '', region: '', province, regency }))}
              onPickRecord={(r) => { setFilters(EMPTY_FILTERS); select(r.id); setTimeout(() => focus(r), 50) }}
            />
            {!isDesktop && (
              <>
                <button onClick={() => { setTab('filter'); setDrawer(true) }} className="relative grid h-11 w-11 place-items-center rounded-md border border-line bg-ivory/95 text-ink shadow-float" aria-label={`Filter${activeCount ? `, ${activeCount} aktif` : ''}`}>
                  <SlidersHorizontal className="h-4 w-4" />
                  {activeCount > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[10px] font-semibold text-onaccent">{activeCount}</span>}
                </button>
                <button onClick={() => { setTab('daftar'); setDrawer(true) }} className="grid h-11 w-11 place-items-center rounded-md border border-line bg-ivory/95 text-ink shadow-float" aria-label="Daftar lokasi"><List className="h-4 w-4" /></button>
              </>
            )}
          </div>

          {activeChips.length > 0 && (
            <div className="absolute left-3 right-16 top-[3.75rem] z-[600] flex gap-1.5 overflow-x-auto pb-1 lg:left-4 lg:right-auto lg:top-[4.25rem] lg:max-w-[560px] lg:flex-wrap" aria-label="Filter aktif">
              {activeChips.map((c) => (
                <button key={c.key} type="button" onClick={c.clear} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-ivory px-2.5 py-1 text-xs text-ink shadow-float hover:border-ink/40" aria-label={`Hapus filter ${c.label}`}>
                  {c.label}<X className="h-3 w-3 text-ink-faint" aria-hidden />
                </button>
              ))}
              {activeChips.length > 1 && <button type="button" onClick={resetFilters} className="shrink-0 rounded-full px-2.5 py-1 text-xs text-ink underline underline-offset-2">Hapus semua</button>}
            </div>
          )}

          <div className={`absolute z-[600] transition-[right] duration-300 ${isDesktop ? 'top-4' : 'top-[4.25rem]'}`} style={{ right: isDesktop && selected ? PANEL_W + 16 : 12 }}>
            <MapControls map={map} onReset={resetView} onFit={() => fitTo(filtered)} canFit={filtered.length > 0} basemap={basemap} setBasemap={setBasemap} overlays={overlays} setOverlays={setOverlays} legendOpen={legendOpen} setLegendOpen={setLegendOpen} symbology={symbology} setSymbology={setSymbology} provinces={provinceMode} setProvinces={setProvinceMode} />
          </div>

          {legendOpen && (!selected || isDesktop) && (
            <div className="absolute bottom-6 left-3 z-[600] animate-fade-in sm:left-4">
              <MapLegend counts={kindCounts} compact={!isDesktop} symbology={symbology} provinces={provinceMode} />
            </div>
          )}

          {!filtered.length && (
            <div className="absolute left-1/2 top-1/2 z-[600] w-[min(340px,90%)] -translate-x-1/2 -translate-y-1/2 rounded-md bg-ivory shadow-panel">
              {!locations.length ? (
                <EmptyState icon={MapPinOff} title="Belum ada laporan" compact action={<Button to="/lapor" size="sm" icon={Megaphone}>Kirim laporan pertama</Button>}>
                  Peta akan menampilkan titik begitu warga mengirim laporan.
                </EmptyState>
              ) : (filters.province || filters.region) && countActiveFilters({ ...filters, province: '', regency: '', region: '' }) === 0 ? (
                <EmptyState icon={MapPinOff} title={`Belum ada laporan di ${filters.regency || filters.province || REGIONS[filters.region].label}`} compact action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button to="/lapor" size="sm" icon={Megaphone}>Laporkan dari wilayah ini</Button>
                    <Button size="sm" variant="secondary" onClick={() => setFilters((f) => ({ ...f, region: '', province: '', regency: '' }))}>Lihat semua wilayah</Button>
                  </div>
                }>
                  Tidak adanya laporan bukan berarti tidak ada masalah air: wilayah ini mungkin belum terjangkau pelapor.
                </EmptyState>
              ) : (
                <EmptyState icon={MapPinOff} title="Tidak ada lokasi yang cocok dengan filter" compact action={<button onClick={resetFilters} className="text-xs font-semibold text-emerald-deep hover:underline">Atur ulang filter</button>}>
                  {activeChips.length ? `Filter aktif: ${activeChips.map((c) => c.label).join(', ')}.` : 'Coba ubah kata pencarian.'}
                </EmptyState>
              )}
            </div>
          )}

          {selected && isDesktop && (
            <div className="absolute inset-y-0 right-0 z-[700] w-[400px] animate-slide-in border-l border-line bg-paper shadow-panel">
              <DetailPanel
                key={selected.id}
                record={selected}
                initiative={initiatives.find((i) => i.locationId === selected.id)}
                onClose={() => select(null)}
                onFocus={() => focus(selected)}
                onPrev={() => step(-1)}
                onNext={() => step(1)}
                position={`${selectedIdx + 1}/${filtered.length}`}
              />
            </div>
          )}
        </div>
      </section>

      {selected && !isDesktop && (
        <div className="fixed inset-x-0 bottom-16 z-[1050] h-[58dvh] animate-slide-up overflow-hidden rounded-t-lg border-t border-line shadow-panel">
          <span className="absolute left-1/2 top-1.5 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-ink/20" aria-hidden />
          <DetailPanel
            key={selected.id}
            record={selected}
            initiative={initiatives.find((i) => i.locationId === selected.id)}
            onClose={() => select(null)}
            onFocus={() => focus(selected)}
            onPrev={() => step(-1)}
            onNext={() => step(1)}
            position={`${selectedIdx + 1}/${filtered.length}`}
          />
        </div>
      )}
    </div>
  )
}
