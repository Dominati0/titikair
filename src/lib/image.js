// Mengecilkan foto di browser sebelum disimpan, agar muat di penyimpanan lokal prototipe.
import { isAllowedImageFile, sniffImageType } from './security'

export async function compressImage(file, maxSide = 1000, quality = 0.72) {
  if (!isAllowedImageFile(file)) {
    throw new Error(`${file?.name || 'Berkas'} bukan gambar JPEG, PNG, WebP, atau GIF yang diizinkan.`)
  }
  const sniffed = await sniffImageType(file)
  if (!sniffed) {
    throw new Error(`${file.name} tidak dapat dibaca sebagai gambar.`)
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve({ name: file.name, src: canvas.toDataURL('image/jpeg', quality) })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`${file.name} tidak dapat dibaca sebagai gambar.`))
    }
    img.src = url
  })
}
