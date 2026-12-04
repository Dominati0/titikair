// Kerangka Penilaian TitikAir — kerangka internal proyek, BUKAN standar resmi pemerintah.
// Enam parameter, masing-masing bernilai 0–3. Total 0–18.
// Penilaian hanya memakai kondisi fisik air dan infrastruktur; tidak pernah menilai perilaku warga.

export const PARAMETERS = [
  {
    key: 'availability',
    label: 'Ketersediaan sumber air',
    options: ['Tersedia sepanjang tahun', 'Berkurang saat musim kemarau', 'Sering tidak tersedia', 'Tidak ada sumber yang layak'],
  },
  {
    key: 'distance',
    label: 'Jarak ke sumber air',
    options: ['Di rumah atau kurang dari 100 m', '100 – 500 m', '500 m – 2 km', 'Lebih dari 2 km'],
  },
  {
    key: 'quality',
    label: 'Kualitas air',
    options: ['Jernih dan layak', 'Sedikit keruh', 'Keruh, berbau, atau berasa', 'Tercemar, tidak layak konsumsi'],
  },
  {
    key: 'population',
    label: 'Jumlah warga terdampak',
    options: ['Kurang dari 250 jiwa', '250 – 999 jiwa', '1.000 – 2.499 jiwa', '2.500 jiwa atau lebih'],
    derived: true,
  },
  {
    key: 'frequency',
    label: 'Frekuensi kekurangan air',
    options: ['Jarang', 'Hanya saat kemarau', 'Hampir setiap bulan', 'Hampir setiap hari'],
  },
  {
    key: 'infrastructure',
    label: 'Kondisi infrastruktur air',
    options: ['Berfungsi baik', 'Perlu perawatan', 'Rusak sebagian', 'Tidak ada atau rusak total'],
  },
]

export const MAX_SCORE = PARAMETERS.length * 3

export const LEVEL_THRESHOLDS = { medium: 7, high: 12 }

export function populationBand(n) {
  const v = Number(n) || 0
  if (v >= 2500) return 3
  if (v >= 1000) return 2
  if (v >= 250) return 1
  return 0
}

export function scoreAssessment(a = {}) {
  return PARAMETERS.reduce((sum, p) => sum + (Number(a[p.key]) || 0), 0)
}

// Aturan kritis: bila tidak ada sumber layak ATAU air tercemar, tingkat minimal "sedang",
// karena kebutuhan dasar tidak terpenuhi meskipun parameter lain rendah.
export function levelFromScore(score, a = {}) {
  let level = score >= LEVEL_THRESHOLDS.high ? 'high' : score >= LEVEL_THRESHOLDS.medium ? 'medium' : 'low'
  if (level === 'low' && (Number(a.availability) === 3 || Number(a.quality) === 3)) level = 'medium'
  return level
}

export function assess(a) {
  const score = scoreAssessment(a)
  return { score, level: levelFromScore(score, a), critical: Number(a.availability) === 3 || Number(a.quality) === 3 }
}

// Indeks prioritas 0–100: 80% dari skor kondisi, 20% dari skala populasi (log),
// sehingga desa kecil dengan kondisi berat tetap berada di atas desa besar dengan kondisi ringan.
export function priorityIndex(record) {
  const conditions = scoreAssessment({ ...record.assessment, population: 0 }) / 15
  const pop = Math.min(1, Math.log10(Math.max(10, record.affectedPopulation || 0)) / Math.log10(5000))
  return Math.round((conditions * 0.8 + pop * 0.2) * 100)
}
