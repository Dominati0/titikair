import '../../lib/leafletSetup'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, GeoJSON, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { WifiOff } from 'lucide-react'
import { markerSVG, clusterSVG, markerKind, symbolOf } from '../../lib/markerShapes'
import { useProvinces } from '../../lib/geo'
import { isVerified } from '../../lib/selectors'
import { SEVERITY, STATUS, INDONESIA_CENTER } from '../../lib/constants'
import { BASEMAPS, OVERLAYS } from './basemaps'
import { playDrop, playRipple } from '../../lib/sound'
import { escapeHtml } from '../../lib/security'

// markerKind/symbolOf tinggal di lib/markerShapes (tanpa Leaflet); diekspor ulang di sini.
export { markerKind, symbolOf }
const Z_ORDER = { high: 300, medium: 200, low: 100, pending: 0, st_action: 300, st_verified: 200, st_review: 100, st_pending: 0 }
const MAX_BOUNDS = L.latLngBounds([-16, 88], [11, 148])
const CLUSTER_RADIUS = 30
const CLUSTER_UNTIL_ZOOM = 9

const iconCache = new Map()
function recordIcon(kind, selected) {
  const key = `${kind}:${selected}`
  if (!iconCache.has(key)) {
    const size = selected ? 34 : 26
    iconCache.set(key, L.divIcon({ className: 'ta-marker', html: markerSVG(kind, { size, selected }), iconSize: [size, size], iconAnchor: [size / 2, size / 2] }))
  }
  return iconCache.get(key)
}
function clusterIcon(counts, total) {
  const size = total >= 10 ? 46 : 40
  return L.divIcon({ className: 'ta-marker', html: clusterSVG(counts, total), iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
}

// Pengelompokan berbasis jarak piksel pada zoom saat ini. Penanda yang dipilih
// tidak pernah ikut dikelompokkan, supaya selalu terlihat.
function computeGroups(map, records, zoom, selectedId) {
  if (zoom >= CLUSTER_UNTIL_ZOOM) return records.map((r) => [r])
  const pts = records.map((r) => ({ r, p: map.project([r.latitude, r.longitude], zoom) }))
  const used = new Set()
  const groups = []
  pts.forEach((a, i) => {
    if (used.has(i)) return
    used.add(i)
    const g = [a.r]
    if (a.r.id !== selectedId) {
      pts.forEach((b, j) => {
        if (used.has(j) || b.r.id === selectedId) return
        if (a.p.distanceTo(b.p) < CLUSTER_RADIUS) { used.add(j); g.push(b.r) }
      })
    }
    groups.push(g)
  })
  return groups
}

function Markers({ records, selectedId, onSelect, clustering, symbology }) {
  const map = useMap()
  const [zoom, setZoom] = useState(map.getZoom())
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) })
  const groups = useMemo(
    () => (clustering ? computeGroups(map, records, zoom, selectedId) : records.map((r) => [r])),
    [map, records, zoom, selectedId, clustering],
  )

  return groups.map((g) => {
    if (g.length === 1) {
      const r = g[0]
      const kind = symbolOf(r, symbology)
      const sev = markerKind(r)
      const selected = r.id === selectedId
      const lvl = sev === 'pending' ? 'belum terverifikasi' : `tingkat ${SEVERITY[sev].label.toLowerCase()}`
      return (
        <Marker
          key={r.id}
          position={[r.latitude, r.longitude]}
          icon={recordIcon(kind, selected)}
          zIndexOffset={selected ? 1000 : Z_ORDER[kind]}
          title={`${r.name}, ${r.regency}: ${lvl}, ${(STATUS[r.verificationStatus] || STATUS.pending).label.toLowerCase()}`}
          keyboard
          eventHandlers={{ click: () => { playDrop(); onSelect?.(r.id) } }}
        />
      )
    }
    const counts = g.reduce((m, r) => { const k = symbolOf(r, symbology); m[k] = (m[k] || 0) + 1; return m }, {})
    const lat = g.reduce((s, r) => s + r.latitude, 0) / g.length
    const lng = g.reduce((s, r) => s + r.longitude, 0) / g.length
    const key = g.map((r) => r.id).sort().join('|')
    return (
      <Marker
        key={key}
        position={[lat, lng]}
        icon={clusterIcon(counts, g.length)}
        zIndexOffset={500}
        title={`${g.length} lokasi berdekatan. Tekan untuk memperbesar.`}
        keyboard
        eventHandlers={{
          click: () => playRipple() || map.flyToBounds(L.latLngBounds(g.map((r) => [r.latitude, r.longitude])), { padding: [80, 80], maxZoom: Math.max(zoom + 2, CLUSTER_UNTIL_ZOOM), duration: 0.6 }),
        }}
      />
    )
  })
}

// Bingkai awal yang memuat semua titik (dipakai pratinjau beranda).
function FitOnce({ records }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || !records.length) return
    done.current = true
    map.fitBounds(L.latLngBounds(records.map((r) => [r.latitude, r.longitude])), { padding: [36, 36], maxZoom: 7 })
  }, [map, records])
  return null
}

// Kelas kepadatan laporan per provinsi (jumlah laporan dalam filter saat ini).
export const DENSITY_BINS = [
  { min: 1, max: 1, color: '#D9DCC6' },
  { min: 2, max: 3, color: '#AEB896' },
  { min: 4, max: 6, color: '#7E9373' },
  { min: 7, max: 9, color: '#4F6E5A' },
  { min: 10, max: Infinity, color: '#203B32' },
]
const densityColor = (n) => DENSITY_BINS.find((b) => n >= b.min && n <= b.max)?.color

// Batas provinsi (geoBoundaries/OSM). mode 'outline' = garis saja, 'density' = koroplet jumlah laporan.
function ProvinceLayer({ records, mode, highlight = [], onProvinceClick, dark }) {
  const { data } = useProvinces()
  const counts = useMemo(() => records.reduce((m, r) => {
    const c = (m[r.province] ||= { total: 0, verified: 0 })
    c.total += 1
    if (isVerified(r)) c.verified += 1
    return m
  }, {}), [records])
  if (!data) return null
  const line = dark ? 'rgba(245,242,233,.75)' : '#4F534B'
  const style = (f) => {
    const name = f.properties.name
    const on = highlight.includes(name)
    const n = counts[name]?.total || 0
    const fill = mode === 'density' && n ? densityColor(n) : on ? '#203B32' : 'transparent'
    return {
      color: on ? (dark ? '#F5F2E9' : '#203B32') : line,
      weight: on ? 2.4 : 0.8,
      opacity: on ? 1 : highlight.length ? 0.35 : 0.7,
      fillColor: fill,
      fillOpacity: mode === 'density' && n ? (highlight.length && !on ? 0.25 : 0.62) : on ? 0.08 : 0,
      dashArray: on ? null : '3 3',
    }
  }
  const onEach = (f, layer) => {
    const name = f.properties.name
    const c = counts[name]
    layer.bindTooltip(`<strong>${escapeHtml(name)}</strong><br>${c ? `${c.total} laporan, ${c.verified} terverifikasi` : 'Belum ada laporan dalam filter ini'}`, { sticky: true, direction: 'top', className: 'ta-tip' })
    layer.on({
      click: () => onProvinceClick?.(name),
      mouseover: () => layer.setStyle({ weight: 2, opacity: 1 }),
      mouseout: () => layer.setStyle(style(f)),
    })
  }
  return <GeoJSON key={`${mode}|${highlight.join(',')}|${JSON.stringify(counts)}|${dark}`} data={data} style={style} onEachFeature={onEach} attribution='Batas provinsi &copy; <a href="https://www.geoboundaries.org">geoBoundaries</a>, OpenStreetMap (ODbL)' />
}

// Skala jarak (metrik) dan koordinat kursor, seperti di perangkat lunak GIS.
function ScaleAndCursor({ showCursor }) {
  const map = useMap()
  const [pos, setPos] = useState(null)
  useEffect(() => {
    const c = L.control.scale({ imperial: false, position: 'bottomright', maxWidth: 110 }).addTo(map)
    return () => c.remove()
  }, [map])
  useMapEvents({
    mousemove: (e) => showCursor && setPos(e.latlng),
    mouseout: () => setPos(null),
    zoomend: () => setPos((p) => (p ? { ...p } : p)),
  })
  if (!showCursor || !pos) return null
  const fmt = (v, pos, neg) => `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`
  return (
    <div className="pointer-events-none absolute bottom-[3.1rem] right-2.5 z-[500] rounded-sm bg-ivory/90 px-2 py-1 text-[0.6875rem] tabular-nums text-ink-soft shadow-float" aria-hidden>
      {fmt(pos.lat, 'LU', 'LS')}, {fmt(pos.lng, 'BT', 'BB')}, zoom {map.getZoom()}
    </div>
  )
}

function AttributionPrefix() {
  const map = useMap()
  useEffect(() => { map.attributionControl?.setPrefix('<a href="https://leafletjs.com" rel="noopener noreferrer">Leaflet</a>') }, [map])
  return null
}

function TileWithStatus({ basemap, overlays = [], onTileError }) {
  const b = BASEMAPS[basemap] || BASEMAPS.light
  return (
    <>
      <TileLayer
        key={basemap}
        url={b.url}
        attribution={b.attribution}
        subdomains={b.subdomains || 'abc'}
        className={b.className}
        maxNativeZoom={b.maxNativeZoom || 18}
        maxZoom={18}
        zIndex={1}
        eventHandlers={{ tileerror: onTileError, tileload: () => onTileError(null) }}
      />
      {overlays
        .filter((k) => OVERLAYS[k] && (!OVERLAYS[k].onlyOn || OVERLAYS[k].onlyOn.includes(basemap)))
        .map((k) => {
          const o = OVERLAYS[k]
          return <TileLayer key={`${k}-${basemap}`} url={o.urls?.[basemap] || o.url} attribution={o.attribution} subdomains={o.subdomains || 'abc'} className={o.className} zIndex={o.zIndex} opacity={o.opacity ?? 1} maxNativeZoom={o.maxNativeZoom || 18} maxZoom={18} />
        })}
    </>
  )
}

export default function IncidentMap({
  records,
  selectedId,
  onSelect,
  onReady,
  basemap = 'light',
  overlays = [],
  clustering = true,
  preview = false,
  className = 'relative',
  initialZoom = 5,
  fitOnLoad = false,
  symbology = 'severity',
  provinces = 'off',
  provinceRecords,
  highlightProvinces = [],
  onProvinceClick,
  scale = false,
  noticeClassName = 'bottom-8 left-1/2 -translate-x-1/2',
}) {
  const [tileFailed, setTileFailed] = useState(false)
  const { error: provinceError } = useProvinces()
  const failCount = useRef(0)
  const onTileError = (e) => {
    if (e === null) { failCount.current = 0; setTileFailed(false); return }
    failCount.current += 1
    if (failCount.current > 6) setTileFailed(true)
  }
  return (
    <div className={`isolate ${className}`}>
      <MapContainer
        center={INDONESIA_CENTER}
        zoom={initialZoom}
        minZoom={typeof window !== 'undefined' && window.innerWidth < 640 ? 3 : 4}
        maxBounds={MAX_BOUNDS}
        maxBoundsViscosity={0.8}
        zoomControl={false}
        scrollWheelZoom={!preview}
        dragging={!preview || !L.Browser.mobile}
        doubleClickZoom={!preview}
        keyboard={!preview}
        zoomSnap={1}
        ref={onReady}
        className="h-full w-full"
        attributionControl
      >
        <TileWithStatus basemap={basemap} overlays={overlays} onTileError={onTileError} />
        {provinces !== 'off' && <ProvinceLayer records={provinceRecords || records} mode={provinces} highlight={highlightProvinces} onProvinceClick={onProvinceClick} dark={!!BASEMAPS[basemap]?.dark} />}
        <Markers records={records} selectedId={selectedId} onSelect={onSelect} clustering={clustering} symbology={symbology} />
        {scale && <ScaleAndCursor showCursor={!L.Browser.mobile} />}
        {fitOnLoad && <FitOnce records={records} />}
        <AttributionPrefix />
      </MapContainer>
      {provinces !== 'off' && provinceError && (
        <div role="status" className="pointer-events-none absolute bottom-16 left-1/2 z-[500] -translate-x-1/2 rounded bg-ivory/95 px-3 py-2 text-xs font-medium text-ink-soft shadow-float">
          Batas provinsi tidak dapat dimuat. Penanda dan filter tetap berfungsi.
        </div>
      )}
      {tileFailed && (
        <div role="status" className={`pointer-events-none absolute z-[500] flex max-w-[calc(100%-1.5rem)] ${noticeClassName} items-center gap-2 rounded bg-ivory/95 px-3 py-2 text-xs font-medium text-ink-soft shadow-float`}>
          <WifiOff className="h-3.5 w-3.5" aria-hidden />
          Peta dasar tidak dapat dimuat. Penanda dan filter tetap berfungsi.
        </div>
      )}
    </div>
  )
}
