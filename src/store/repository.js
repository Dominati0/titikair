// Lapisan penyimpanan. Prototipe memakai localStorage di atas data JSON lokal.
// Untuk Supabase, buat objek dengan fungsi yang sama (load, save, reset) yang
// memanggil supabase.from('locations') / supabase.from('initiatives'), lalu
// ganti `repository` di bawah. Komponen UI tidak perlu diubah.
import seedLocations from '../data/locations.json'
import seedInitiatives from '../data/initiatives.json'
import { LIMITS, sanitizeStore } from '../lib/security'

const KEY = 'titikair:data:v1'

const seed = () => sanitizeStore({
  locations: structuredClone(seedLocations),
  initiatives: structuredClone(seedInitiatives),
}, { locations: [], initiatives: [] })

export const localRepository = {
  load() {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return seed()
      if (raw.length > LIMITS.storeBytes) return seed()
      const parsed = JSON.parse(raw)
      return sanitizeStore(parsed, seed())
    } catch {
      return seed()
    }
  },
  save(state) {
    // Melempar error bila kuota penyimpanan penuh; ditangani oleh pemanggil.
    const clean = sanitizeStore(state, null)
    if (!clean) throw new Error('Data tidak valid')
    localStorage.setItem(KEY, JSON.stringify({ locations: clean.locations, initiatives: clean.initiatives }))
  },
  reset() {
    try { localStorage.removeItem(KEY) } catch { /* abaikan */ }
    return seed()
  },
}

export const repository = localRepository
