// Lapisan penyimpanan. Prototipe memakai localStorage di atas data JSON lokal.
// Untuk Supabase, buat objek dengan fungsi yang sama (load, save, reset) yang
// memanggil supabase.from('locations') / supabase.from('initiatives'), lalu
// ganti `repository` di bawah. Komponen UI tidak perlu diubah.
import seedLocations from '../data/locations.json'
import seedInitiatives from '../data/initiatives.json'

const KEY = 'titikair:data:v1'

const seed = () => ({
  locations: structuredClone(seedLocations),
  initiatives: structuredClone(seedInitiatives),
})

export const localRepository = {
  load() {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return seed()
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed.locations) || !Array.isArray(parsed.initiatives)) return seed()
      return parsed
    } catch {
      return seed()
    }
  },
  save(state) {
    // Melempar error bila kuota penyimpanan penuh; ditangani oleh pemanggil.
    localStorage.setItem(KEY, JSON.stringify({ locations: state.locations, initiatives: state.initiatives }))
  },
  reset() {
    try { localStorage.removeItem(KEY) } catch { /* abaikan */ }
    return seed()
  },
}

export const repository = localRepository
