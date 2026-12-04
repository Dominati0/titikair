import '../../lib/leafletSetup'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useEffect } from 'react'
import { markerSVG } from '../../lib/markerShapes'
import { BASEMAPS, OVERLAYS } from '../map/basemaps'
import { INDONESIA_CENTER } from '../../lib/constants'

const pin = L.divIcon({ className: 'ta-marker', html: markerSVG('pending', { size: 30, selected: true }), iconSize: [30, 30], iconAnchor: [15, 15] })

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))) })
  return null
}
// Saat belum ada titik, dekatkan peta ke provinsi yang dipilih agar mudah mengklik lokasi.
function FocusHint({ hint, has }) {
  const map = useMap()
  const key = hint ? hint.join(',') : ''
  useEffect(() => {
    if (hint && !has) map.flyTo(hint, 8, { duration: 0.7 })
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

function Recenter({ lat, lng }) {
  const map = useMap()
  useEffect(() => {
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      if (!map.getBounds().pad(-0.15).contains([lat, lng])) map.flyTo([lat, lng], Math.max(map.getZoom(), 9), { duration: 0.6 })
    }
  }, [lat, lng, map])
  return null
}

// Peta kecil untuk memilih koordinat dengan klik. Nilai tetap bisa diketik manual.
export default function CoordinatePicker({ lat, lng, onPick, hint, className = 'h-64' }) {
  const la = lat === '' || lat == null ? NaN : Number(lat)
  const lo = lng === '' || lng == null ? NaN : Number(lng)
  const has = Number.isFinite(la) && Number.isFinite(lo)
  const b = BASEMAPS.light
  const labels = OVERLAYS.labels
  return (
    <div className={`relative isolate overflow-hidden rounded border border-line ${className}`}>
      <MapContainer center={has ? [la, lo] : INDONESIA_CENTER} zoom={has ? 9 : 4} minZoom={4} className="h-full w-full" scrollWheelZoom={false} attributionControl>
        <TileLayer url={b.url} attribution={b.attribution} className={b.className} maxNativeZoom={16} maxZoom={18} />
        <TileLayer url={labels.urls.light} attribution={labels.attribution} className={labels.className} maxNativeZoom={16} maxZoom={18} zIndex={4} />
        <ClickHandler onPick={onPick} />
        <Recenter lat={la} lng={lo} />
        <FocusHint hint={hint} has={has} />
        {has && (
          <Marker
            position={[la, lo]}
            icon={pin}
            draggable
            eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onPick(Number(p.lat.toFixed(5)), Number(p.lng.toFixed(5))) } }}
          />
        )}
      </MapContainer>
      <p className="pointer-events-none absolute bottom-2 left-2 z-[500] rounded-sm bg-ivory/95 px-2 py-1 text-2xs font-medium text-ink-soft shadow-float">
        Klik peta atau geser penanda untuk menentukan titik
      </p>
    </div>
  )
}
