// Foto HD dari Unsplash (lisensi Unsplash: bebas dipakai). Semua foto dimuat langsung
// dari server Unsplash dalam beberapa ukuran agar tajam di layar retina tapi tetap ringan.
// Komponen <Photo> menampilkan ilustrasi pengganti bila foto gagal dimuat atau sedang offline.
// Foto adalah ilustrasi lanskap dan kehidupan di Indonesia, BUKAN dokumentasi lokasi data simulasi.

const u = (id) => ({
  src: (w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`,
})

export const PHOTOS = {
  // Foto hero dari tim TitikAir: disimpan lokal, tidak diubah selain dipotong lewat CSS.
  // Ukuran asli 1024 px, jadi tidak diperbesar di luar ukuran itu.
  heroWater: {
    src: (w) => (w <= 640 ? './photos/hero-air-640.jpg' : './photos/hero-air-1024.jpg'),
    widths: [640, 1024],
    alt: 'Anak-anak dan perempuan berjalan pulang membawa jeriken dan ember air di atas kepala',
    caption: 'Membawa air pulang ke rumah',
    credit: 'Dokumentasi tim TitikAir',
    local: true,
  },
  wairinding: {
    ...u('1581090829934-64c631cefed5'),
    alt: 'Seseorang berjalan melintasi padang rumput kering di Bukit Wairinding, Sumba Timur',
    caption: 'Padang savana Bukit Wairinding, Sumba Timur, NTT',
    credit: 'Febiyan',
    href: 'https://unsplash.com/photos/hYFt6InTIKE',
  },
  sumbaHills: {
    ...u('1749366993894-01452f03855f'),
    alt: 'Perbukitan bergelombang di Sumba Timur diterpa cahaya matahari',
    caption: 'Perbukitan Sumba Timur, NTT',
    credit: 'Fadhil Abhimantra',
    href: 'https://unsplash.com/photos/863kXmUJuOM',
  },
  sumbaRoad: {
    ...u('1749367111340-bd7a5e501f48'),
    alt: 'Jalan berkelok melintasi lanskap hijau Sumba Timur dilihat dari udara',
    caption: 'Jalan antardesa di Sumba Timur, NTT',
    credit: 'Fadhil Abhimantra',
    href: 'https://unsplash.com/photos/d9VU1CI8xrs',
  },
  ratenggaro: {
    ...u('1575164498249-7ade27d0b340'),
    alt: 'Rumah adat beratap menara di Kampung Ratenggaro, Sumba Barat Daya',
    caption: 'Kampung adat Ratenggaro, Sumba Barat Daya, NTT',
    credit: 'Marcella Oscar',
    href: 'https://unsplash.com/photos/vSXJBIjucxE',
  },
  children: {
    ...u('1749369764737-e3f3e5c8f8b9'),
    alt: 'Anak-anak duduk dan bermain di dekat batu kubur megalitik di Sumba Barat Daya',
    caption: 'Anak-anak di Sumba Barat Daya, NTT',
    credit: 'Fadhil Abhimantra',
    href: 'https://unsplash.com/photos/wapHp1hQOQ4',
  },
  faucet: {
    ...u('1558300253-99300d030b8a'),
    alt: 'Keran air logam dari dekat',
    credit: 'Jack Carter',
    href: 'https://unsplash.com/photos/-JcraKNNnQQ',
  },
  handsWater: {
    ...u('1538300342682-cf57afb97285'),
    alt: 'Air dituangkan ke telapak tangan',
    credit: 'mrjn Photography',
    href: 'https://unsplash.com/photos/YpZ2cj4s0oo',
  },
  sprout: {
    ...u('1672761619560-f13835a70830'),
    alt: 'Tunas hijau tumbuh dari celah tanah yang retak dan kering',
    credit: 'Bogomil Mihaylov',
    href: 'https://unsplash.com/photos/Lt7aIJTeprQ',
  },
  subak: {
    ...u('1730697897511-bafe1f939e6b'),
    alt: 'Sawah terasering Jatiluwih yang dialiri sistem subak, dilihat dari udara',
    caption: 'Sawah Jatiluwih, Bali, dialiri sistem subak',
    credit: 'Eyestetix Studio',
    href: 'https://unsplash.com/photos/V8_5LeatPdE',
  },
  rajaAmpat: {
    ...u('1703769605314-502c031fe751'),
    alt: 'Sungai berwarna toska berkelok di antara bukit hijau Misool, Raja Ampat',
    caption: 'Misool, Raja Ampat, Papua Barat Daya',
    credit: 'Simon Spring',
    href: 'https://unsplash.com/photos/31g-OHQByK8',
  },
}

export const HERO_PHOTO = PHOTOS.wairinding
