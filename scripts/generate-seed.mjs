// Generates src/data/locations.json from compact seed rows.
// Severity is derived from the same assessment framework used in the app (src/lib/assessment.js)
// so the seed never contradicts the methodology shown to users.
import { writeFileSync } from 'node:fs'
import { scoreAssessment, levelFromScore, populationBand } from '../src/lib/assessment.js'

// [name, province, regency, lat, lng, pop, cause, source, problem, [avail, dist, quality, freq, infra], status, date, desc]
const rows = [
  ['Desa Oe Mnanu', 'Nusa Tenggara Timur', 'Kupang', -9.968, 123.912, 860, 'drought', 'well', 'scarcity', [3, 2, 1, 3, 2], 'verified', '2026-01-14', 'Sumur gali warga mengering sejak awal kemarau. Warga membeli air tangki untuk kebutuhan minum dan memasak.'],
  ['Desa Fatu Naen', 'Nusa Tenggara Timur', 'Timor Tengah Selatan', -9.792, 124.341, 1240, 'distance', 'spring', 'access', [2, 3, 1, 2, 3], 'assistance_planning', '2026-01-28', 'Mata air terdekat berada di lembah sekitar 3 km. Pengambilan air dilakukan berjalan kaki dengan jeriken.'],
  ['Desa Lele Bota', 'Nusa Tenggara Timur', 'Timor Tengah Utara', -9.512, 124.402, 540, 'infrastructure', 'piped', 'reliability', [2, 1, 1, 2, 3], 'verified', '2026-02-09', 'Jaringan pipa desa rusak akibat longsor. Air hanya mengalir dua kali seminggu.'],
  ['Desa Haliwen Atas', 'Nusa Tenggara Timur', 'Belu', -9.142, 124.958, 410, 'drought', 'rainwater', 'scarcity', [3, 2, 1, 2, 2], 'verified', '2026-02-22', 'Penampungan air hujan tidak cukup menampung kebutuhan saat kemarau panjang.'],
  ['Desa Kambata Lulu', 'Nusa Tenggara Timur', 'Sumba Timur', -9.861, 120.392, 1520, 'drought', 'spring', 'scarcity', [3, 3, 2, 3, 3], 'completed', '2026-01-08', 'Debit mata air turun drastis. Warga antre sejak dini hari dan sebagian memakai air sungai yang keruh.'],
  ['Desa Wee Rame', 'Nusa Tenggara Timur', 'Sumba Barat Daya', -9.548, 119.214, 930, 'distance', 'well', 'access', [2, 3, 2, 2, 2], 'verified', '2026-03-05', 'Satu sumur komunal melayani beberapa dusun dengan jarak tempuh lebih dari 2 km.'],
  ['Desa Lewo Ara', 'Nusa Tenggara Timur', 'Flores Timur', -8.402, 122.879, 380, 'contamination', 'well', 'quality', [1, 1, 3, 1, 2], 'under_review', '2026-10-18', 'Air sumur terasa payau dan berbau setelah intrusi air laut. Warga mengeluhkan gangguan pencernaan.'],
  ['Desa Mola Pura', 'Nusa Tenggara Timur', 'Alor', -8.248, 124.661, 290, 'infrastructure', 'rainwater', 'reliability', [2, 2, 1, 2, 3], 'pending', '2026-11-19', 'Bak penampung desa retak dan belum diperbaiki. Laporan baru dari warga, belum ditinjau.'],
  ['Desa Golo Rentu', 'Nusa Tenggara Timur', 'Manggarai Timur', -8.705, 120.612, 670, 'distance', 'river', 'access', [1, 3, 2, 1, 2], 'verified', '2026-04-11', 'Warga mengambil air dari sungai di kaki bukit. Jalur curam dan licin saat hujan.'],
  ['Desa Oe Seli', 'Nusa Tenggara Timur', 'Rote Ndao', -10.752, 123.148, 720, 'drought', 'well', 'scarcity', [3, 2, 2, 3, 2], 'assistance_planning', '2026-05-02', 'Sumur bor desa berhenti berproduksi saat kemarau. Air tanah dangkal terasa payau.'],

  ['Desa Sukadana Timur', 'Nusa Tenggara Barat', 'Lombok Timur', -8.74, 116.542, 1980, 'drought', 'well', 'scarcity', [2, 2, 1, 3, 2], 'verified', '2026-06-03', 'Wilayah selatan Lombok Timur mengalami kemarau panjang. Distribusi air bersih dari pemerintah belum rutin.'],
  ['Desa Mertak Lauk', 'Nusa Tenggara Barat', 'Lombok Tengah', -8.821, 116.302, 760, 'drought', 'tanker', 'cost', [2, 2, 1, 2, 2], 'verified', '2026-06-21', 'Warga membeli air tangki dengan biaya yang memberatkan rumah tangga berpenghasilan rendah.'],
  ['Desa Doro Wela', 'Nusa Tenggara Barat', 'Bima', -8.552, 118.602, 1130, 'infrastructure', 'piped', 'reliability', [2, 1, 1, 2, 3], 'under_review', '2026-10-30', 'Pompa air desa rusak dan suku cadang belum tersedia.'],
  ['Desa Kempo Baru', 'Nusa Tenggara Barat', 'Dompu', -8.602, 118.348, 470, 'drought', 'spring', 'scarcity', [1, 2, 0, 1, 1], 'verified', '2026-07-09', 'Debit mata air menurun pada puncak kemarau, namun masih ada sumber alternatif.'],
  ['Desa Labu Sawo', 'Nusa Tenggara Barat', 'Sumbawa', -8.648, 117.296, 320, 'other', 'borewell', 'cost', [1, 1, 1, 1, 1], 'rejected', '2026-08-12', 'Laporan duplikat dari lokasi yang sama dengan laporan sebelumnya.'],

  ['Desa Cikedung Lor', 'Jawa Barat', 'Indramayu', -6.452, 108.198, 2650, 'contamination', 'river', 'quality', [1, 1, 3, 2, 2], 'verified', '2026-07-24', 'Air saluran irigasi yang dipakai warga tercemar limbah. Sumur dangkal keruh dan berbau.'],
  ['Desa Pakisjaya Hilir', 'Jawa Barat', 'Karawang', -6.088, 107.402, 1460, 'contamination', 'well', 'quality', [1, 0, 2, 1, 1], 'verified', '2026-08-04', 'Air sumur di pesisir mulai asin. Sebagian warga sudah beralih ke air isi ulang.'],
  ['Desa Mekarsari Kidul', 'Jawa Barat', 'Garut', -7.502, 107.802, 540, 'drought', 'spring', 'scarcity', [2, 2, 0, 2, 1], 'verified', '2026-08-19', 'Mata air desa menyusut saat kemarau. Air masih tersedia dalam jumlah terbatas.'],
  ['Desa Sindangbarang Wetan', 'Jawa Barat', 'Cianjur', -7.262, 107.112, 380, 'infrastructure', 'piped', 'reliability', [1, 1, 0, 1, 2], 'pending', '2026-11-22', 'Pipa transmisi dari mata air bocor di beberapa titik. Laporan baru, menunggu verifikasi.'],

  ['Desa Paranggupito Kidul', 'Jawa Tengah', 'Wonogiri', -8.012, 110.948, 1720, 'drought', 'rainwater', 'scarcity', [3, 2, 1, 3, 2], 'verified', '2026-08-28', 'Wilayah karst dengan sedikit air permukaan. Warga bergantung pada penampungan air hujan dan droping air.'],
  ['Desa Tawangharjo Kulon', 'Jawa Tengah', 'Grobogan', -7.102, 110.952, 980, 'drought', 'well', 'scarcity', [2, 1, 1, 2, 1], 'verified', '2026-09-06', 'Sumur warga mengering pada bulan Agustus hingga Oktober.'],
  ['Desa Sumber Rejo', 'Jawa Tengah', 'Rembang', -6.792, 111.448, 640, 'drought', 'well', 'scarcity', [2, 2, 1, 2, 2], 'assistance_planning', '2026-09-15', 'Kemarau menurunkan muka air tanah. Warga mengambil air di desa tetangga.'],
  ['Desa Jepon Wetan', 'Jawa Tengah', 'Blora', -7.048, 111.498, 450, 'distance', 'well', 'access', [1, 1, 1, 1, 1], 'verified', '2026-09-27', 'Sumur yang masih berair hanya ada di satu dusun, sekitar 1 km dari permukiman utama.'],
  ['Desa Sukolilo Lor', 'Jawa Tengah', 'Pati', -6.902, 110.998, 820, 'other', 'well', 'quality', [1, 1, 2, 1, 1], 'under_review', '2026-11-04', 'Air sumur keruh setelah banjir. Perlu uji kualitas air untuk memastikan kelayakan.'],

  ['Desa Bontomate', 'Sulawesi Selatan', 'Jeneponto', -5.622, 119.748, 1340, 'drought', 'well', 'scarcity', [3, 2, 1, 3, 2], 'verified', '2026-09-30', 'Lahan kering dengan curah hujan rendah. Sumur gali tidak berair selama kemarau.'],
  ['Desa Laikang Baru', 'Sulawesi Selatan', 'Takalar', -5.452, 119.502, 610, 'contamination', 'well', 'quality', [1, 1, 1, 1, 1], 'verified', '2026-10-07', 'Air sumur dekat tambak terasa payau. Warga membeli air galon untuk minum.'],
  ['Desa Bontosikuyu', 'Sulawesi Selatan', 'Kepulauan Selayar', -6.198, 120.482, 520, 'infrastructure', 'rainwater', 'reliability', [2, 1, 1, 2, 2], 'pending', '2026-11-12', 'Penampungan air hujan komunal bocor. Menunggu peninjauan admin.'],
  ['Desa Kahu Tengah', 'Sulawesi Selatan', 'Bone', -4.702, 120.198, 290, 'other', 'spring', 'reliability', [1, 0, 0, 1, 1], 'rejected', '2026-10-21', 'Koordinat laporan tidak sesuai dengan lokasi desa yang disebutkan; pelapor diminta mengirim ulang.'],

  ['Desa Sungai Kakap Hulu', 'Kalimantan Barat', 'Kubu Raya', -0.402, 109.498, 1180, 'contamination', 'river', 'quality', [1, 1, 3, 1, 2], 'verified', '2026-10-11', 'Air sungai bergambut berwarna cokelat dan asam. Warga tidak memiliki unit pengolahan air.'],
  ['Desa Pangkoh Hilir', 'Kalimantan Tengah', 'Pulang Pisau', -2.802, 114.098, 870, 'contamination', 'river', 'quality', [2, 1, 3, 2, 2], 'verified', '2026-10-25', 'Air gambut asam menjadi satu-satunya sumber. Saat kemarau sungai surut dan kebakaran lahan memperburuk kualitas.'],
  ['Desa Haruyan Seberang', 'Kalimantan Selatan', 'Hulu Sungai Tengah', -2.602, 115.248, 430, 'infrastructure', 'piped', 'reliability', [1, 1, 1, 2, 2], 'pending', '2026-11-24', 'Air PDAM sering mati selama beberapa hari. Laporan baru masuk.'],
  ['Desa Muara Kaman Ulu', 'Kalimantan Timur', 'Kutai Kartanegara', -0.452, 116.998, 690, 'contamination', 'river', 'quality', [1, 1, 2, 1, 2], 'under_review', '2026-11-09', 'Sungai keruh akibat sedimentasi. Warga meminta uji kualitas air.'],
]

const STATUS_FLOW = ['pending', 'under_review', 'verified', 'assistance_planning', 'completed']
function addDays(iso, d) { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10) }

const notes = {
  pending: 'Laporan diterima dari warga.',
  under_review: 'Admin mulai meninjau bukti dan koordinat.',
  verified: 'Laporan terverifikasi melalui konfirmasi lapangan.',
  assistance_planning: 'Masuk daftar perencanaan bantuan bersama mitra.',
  completed: 'Intervensi selesai dan dipantau berkala.',
  rejected: 'Laporan ditolak.',
}

const out = rows.map((r, i) => {
  const [name, province, regency, latitude, longitude, affectedPopulation, primaryCause, waterSource, primaryProblem, a, status, reportDate, description] = r
  const assessment = { availability: a[0], distance: a[1], quality: a[2], population: populationBand(affectedPopulation), frequency: a[3], infrastructure: a[4] }
  const severity = levelFromScore(scoreAssessment(assessment), assessment)
  let history
  if (status === 'rejected') {
    history = [
      { status: 'pending', date: reportDate, note: notes.pending },
      { status: 'under_review', date: addDays(reportDate, 2), note: notes.under_review },
      { status: 'rejected', date: addDays(reportDate, 5), note: description },
    ]
  } else {
    const upto = STATUS_FLOW.indexOf(status)
    history = STATUS_FLOW.slice(0, upto + 1).map((s, k) => ({ status: s, date: addDays(reportDate, [0, 2, 6, 20, 75][k]), note: notes[s] }))
  }
  return {
    id: `TA-${String(i + 1).padStart(3, '0')}`,
    name, province, regency, latitude, longitude,
    severity, verificationStatus: status, affectedPopulation, primaryCause, waterSource, primaryProblem,
    assessment, description, reportDate, photos: [], history, source: 'sample',
  }
})
writeFileSync(new URL('../src/data/locations.json', import.meta.url), JSON.stringify(out, null, 2))
console.log(out.length, 'records', out.reduce((m, r) => ((m[r.severity] = (m[r.severity] || 0) + 1), m), {}))
