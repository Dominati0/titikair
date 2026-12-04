import L from 'leaflet'

// Leaflet menjadwalkan akhir animasi zoom dengan setTimeout 250 ms yang tidak bisa dibatalkan.
// Bila pengguna berpindah halaman saat animasi berjalan, peta sudah dihapus dan callback itu
// melempar "Cannot read properties of undefined (reading '_leaflet_pos')". Penjaga ini
// membuat callback tersebut diam bila peta sudah tidak ada.
const guard = (name) => {
  const original = L.Map.prototype[name]
  L.Map.prototype[name] = function guarded(...args) {
    if (!this._mapPane) return name === '_getMapPanePos' ? L.point(0, 0) : undefined
    return original.apply(this, args)
  }
}
;['_onZoomTransitionEnd', '_getMapPanePos', '_catchTransitionEnd'].forEach(guard)
