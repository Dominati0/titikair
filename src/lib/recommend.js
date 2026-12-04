// Rekomendasi intervensi awal yang bersifat indikatif.
// Keputusan akhir tetap melalui musyawarah warga dan kajian teknis di lapangan.
const BY_CAUSE = {
  drought: {
    base: 'Penampungan air hujan rumah tangga dan pemantauan debit sumber air saat kemarau.',
    high: 'Distribusi air darurat terjadwal, lalu kajian sumur bor dalam atau penampungan komunal.',
  },
  infrastructure: {
    base: 'Perbaikan jaringan dan pembentukan tim perawatan desa dengan suku cadang lokal.',
    high: 'Penggantian pompa atau pipa utama, disertai pelatihan operator dari warga.',
  },
  contamination: {
    base: 'Uji kualitas air di laboratorium dan edukasi pengolahan air rumah tangga.',
    high: 'Unit pengolahan air skala desa dan pasokan air minum sementara selama uji kualitas.',
  },
  distance: {
    base: 'Titik keran umum lebih dekat ke permukiman atau penampungan antara.',
    high: 'Sistem perpipaan gravitasi atau pompa tenaga surya dari sumber ke permukiman.',
  },
  other: {
    base: 'Asesmen lapangan untuk memastikan penyebab utama sebelum menentukan intervensi.',
    high: 'Asesmen lapangan prioritas bersama pemerintah desa dan mitra teknis.',
  },
}

export function recommendIntervention(record) {
  const c = BY_CAUSE[record.primaryCause] || BY_CAUSE.other
  return record.severity === 'high' ? c.high : c.base
}
