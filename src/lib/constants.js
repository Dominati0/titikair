export const SEVERITY = {
  low: {
    label: 'Rendah',
    color: '#3F8A5E',
    tint: 'rgba(63,138,94,0.12)',
    shape: 'circle',
    summary: 'Kesulitan terbatas; masih ada sumber air alternatif.',
  },
  medium: {
    label: 'Sedang',
    color: '#D29A2E',
    tint: 'rgba(210,154,46,0.13)',
    shape: 'diamond',
    summary: 'Ketersediaan air tidak stabil dan mengganggu aktivitas harian.',
  },
  high: {
    label: 'Tinggi',
    color: '#C4553A',
    tint: 'rgba(196,85,58,0.12)',
    shape: 'triangle',
    summary: 'Sangat sulit memenuhi kebutuhan dasar air bersih.',
  },
}
export const SEVERITY_ORDER = ['high', 'medium', 'low']
export const PENDING_COLOR = '#8A877C'

// Alur status laporan. "rejected" berada di luar alur utama.
// Satu sumber untuk semua tampilan status: label (lencana, filter), long (riwayat),
// desc (arti dalam bahasa sehari-hari) dan next (apa yang terjadi berikutnya).
export const STATUS = {
  pending: {
    label: 'Menunggu', long: 'Menunggu peninjauan', tone: 'slate', dot: '#8A877C',
    desc: 'Laporan sudah diterima tetapi belum diperiksa admin.',
    next: 'Admin akan memeriksa titik lokasi, cerita, dan foto.',
  },
  under_review: {
    label: 'Ditinjau', long: 'Sedang ditinjau', tone: 'amber', dot: '#D29A2E',
    desc: 'Admin sedang memeriksa bukti dan koordinat, dan mungkin menghubungi pelapor.',
    next: 'Laporan akan diverifikasi, atau ditolak dengan alasan yang dicatat.',
  },
  verified: {
    label: 'Terverifikasi', long: 'Terverifikasi', tone: 'teal', dot: '#3F8A5E',
    desc: 'Kondisi sudah dikonfirmasi dan tingkat keparahan ditetapkan admin.',
    next: 'Lokasi masuk daftar prioritas untuk perencanaan bantuan.',
  },
  assistance_planning: {
    label: 'Bantuan direncanakan', long: 'Bantuan direncanakan', tone: 'olive', dot: '#78866B',
    desc: 'Bantuan sedang disusun bersama warga dan mitra.',
    next: 'Pelaksanaan bantuan di lapangan.',
  },
  completed: {
    label: 'Bantuan selesai', long: 'Bantuan selesai', tone: 'forest', dot: '#203B32',
    desc: 'Bantuan sudah dilaksanakan di lokasi ini.',
    next: null,
  },
  rejected: {
    label: 'Ditolak', long: 'Ditolak', tone: 'red', dot: '#C4553A',
    desc: 'Laporan tidak dapat diverifikasi, misalnya duplikat atau titik tidak sesuai. Alasannya tercatat di riwayat.',
    next: 'Pelapor dapat mengirim laporan baru dengan keterangan tambahan.',
  },
}
export const STATUS_FLOW = ['pending', 'under_review', 'verified', 'assistance_planning', 'completed']
export const VERIFIED_STATUSES = ['verified', 'assistance_planning', 'completed']
export const UNVERIFIED_STATUSES = ['pending', 'under_review']

export const CAUSES = {
  drought: 'Kekeringan',
  infrastructure: 'Keterbatasan infrastruktur',
  contamination: 'Pencemaran air',
  distance: 'Sumber air jauh',
  other: 'Penyebab lain',
  unknown: 'Belum diketahui',
}

export const WATER_SOURCES = {
  well: 'Sumur gali',
  borewell: 'Sumur bor',
  spring: 'Mata air',
  river: 'Sungai',
  rainwater: 'Penampungan air hujan',
  piped: 'Perpipaan / PDAM',
  tanker: 'Air tangki (membeli)',
}

export const PROBLEMS = {
  scarcity: 'Air tidak cukup',
  quality: 'Kualitas air buruk',
  access: 'Sumber air sulit dijangkau',
  reliability: 'Pasokan tidak menentu',
  cost: 'Harga air memberatkan',
}

export const INITIATIVE_STATUS = {
  planned: 'Direncanakan',
  in_progress: 'Berjalan',
  completed: 'Selesai',
}

export const PROVINCES = [
  'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Bengkulu', 'Sumatera Selatan',
  'Kepulauan Bangka Belitung', 'Lampung', 'Banten', 'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta',
  'Jawa Timur', 'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat', 'Kalimantan Tengah',
  'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah',
  'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Maluku', 'Maluku Utara', 'Papua Barat Daya',
  'Papua Barat', 'Papua Tengah', 'Papua', 'Papua Pegunungan', 'Papua Selatan',
]

// Kotak batas kasar wilayah Indonesia untuk validasi koordinat dan batas peta.
export const INDONESIA_BOUNDS = { south: -11.2, north: 6.3, west: 94.7, east: 141.2 }
export const INDONESIA_CENTER = [-2.6, 118.0]
