// Meneruskan laporan baru ke tim lewat Netlify Forms.
// Netlify menerima kiriman ke form "laporan" (dideklarasikan statis di index.html) lalu
// mengirim email notifikasi ke alamat yang diatur di dasbor Netlify. Alamat email tidak
// ada di kode. Di luar Netlify (mis. localhost) kiriman gagal dan laporan tetap tersimpan lokal.
import { CAUSES, PROBLEMS, SEVERITY, WATER_SOURCES } from './constants'
import { PARAMETERS } from './assessment'
import { isSafeImageSrc, photoSrc } from './security'

export const FORM_NAME = 'laporan'

function dataUrlToBlob(dataUrl) {
  if (!isSafeImageSrc(dataUrl)) throw new Error('Foto tidak valid')
  const [head, body] = dataUrl.split(',')
  const mime = head.match(/data:(image\/(?:jpeg|jpg|png|webp|gif));/i)?.[1] || 'image/jpeg'
  const bin = atob(body)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

// record: objek lokasi yang baru disimpan (status pending).
export async function sendReportToTeam(record, { timeoutMs = 15000 } = {}) {
  const fd = new FormData()
  const lat = Number(record.latitude).toFixed(5)
  const lng = Number(record.longitude).toFixed(5)
  const fields = {
    'form-name': FORM_NAME,
    'bot-field': '',
    nomor_laporan: record.id,
    nama_lokasi: record.name,
    kabupaten_kota: record.regency,
    provinsi: record.province,
    koordinat: `${lat}, ${lng}`,
    peta_google: `https://www.google.com/maps?q=${lat},${lng}`,
    sumber_air: WATER_SOURCES[record.waterSource] || record.waterSource,
    warga_terdampak: String(record.affectedPopulation),
    masalah_utama: PROBLEMS[record.primaryProblem] || record.primaryProblem,
    penyebab: CAUSES[record.primaryCause] || record.primaryCause,
    tingkat_indikatif: SEVERITY[record.severity]?.label || record.severity,
    penilaian: PARAMETERS.map((p) => `${p.label}: ${p.options[record.assessment[p.key]] ?? '-'}`).join('\n'),
    cerita: record.description,
    kontak_pelapor: record.reporter || '(tidak diisi)',
    jumlah_foto: String(record.photos?.length || 0),
    dikirim: new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }),
  }
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v))
  ;(record.photos || []).slice(0, 4).forEach((ph, i) => {
    const src = photoSrc(ph)
    if (src) fd.append(`foto_${i + 1}`, dataUrlToBlob(src), `${record.id}-foto-${i + 1}.jpg`)
  })
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    // Jangan set Content-Type: browser menambahkan boundary multipart sendiri.
    const res = await fetch('/', { method: 'POST', body: fd, signal: ctrl.signal })
    return res.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  } finally {
    clearTimeout(t)
  }
}
