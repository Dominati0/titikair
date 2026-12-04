// Batas provinsi untuk peta dan pencocokan titik.
// Sumber: geoBoundaries gbOpen IDN ADM1 (OpenStreetMap, lisensi ODbL 1.0), tahun batas 2017,
// disederhanakan ~1 km (scripts di luar repo). Berisi 34 provinsi: pemekaran Papua 2022
// (Papua Selatan, Papua Tengah, Papua Pegunungan, Papua Barat Daya) BELUM tercakup.
import { useEffect, useState } from 'react'

export const BOUNDARY_SOURCE = 'Batas provinsi: geoBoundaries/OpenStreetMap (ODbL), tahun 2017'
export const MISSING_PROVINCES = ['Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan']

// Kelompok kawasan berdasarkan pulau besar. Pembagian geografis baku, bukan data laporan.
export const REGIONS = {
  sumatera: { label: 'Sumatera', provinces: ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Bengkulu', 'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Lampung'] },
  jawa: { label: 'Jawa', provinces: ['Banten', 'DKI Jakarta', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur'] },
  balinusra: { label: 'Bali dan Nusa Tenggara', provinces: ['Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur'] },
  kalimantan: { label: 'Kalimantan', provinces: ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara'] },
  sulawesi: { label: 'Sulawesi', provinces: ['Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara'] },
  maluku: { label: 'Maluku', provinces: ['Maluku', 'Maluku Utara'] },
  papua: { label: 'Papua', provinces: ['Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Tengah', 'Papua Pegunungan', 'Papua Selatan'] },
}
export const regionOf = (province) => Object.keys(REGIONS).find((k) => REGIONS[k].provinces.includes(province)) || null

let cache = null
export function loadProvinces() {
  if (!cache) {
    cache = fetch('./geo/provinsi.json')
      .then((r) => { if (!r.ok) throw new Error('Batas provinsi gagal dimuat'); return r.json() })
      .then((fc) => {
        fc.features.forEach((f) => { f.bbox = bboxOf(f.geometry.coordinates) })
        return fc
      })
      .catch((e) => { cache = null; throw e })
  }
  return cache
}

export function useProvinces() {
  const [state, setState] = useState({ data: null, error: null })
  useEffect(() => {
    let alive = true
    loadProvinces().then((data) => alive && setState({ data, error: null }), (error) => alive && setState({ data: null, error }))
    return () => { alive = false }
  }, [])
  return state
}

function bboxOf(multi) {
  let w = 180, s = 90, e = -180, n = -90
  for (const poly of multi) for (const [x, y] of poly[0]) { if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y }
  return [w, s, e, n]
}

function inRing(x, y, ring) {
  let c = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

// Nama provinsi yang memuat titik, atau null bila di laut / di luar data.
export function provinceAt(fc, lat, lng) {
  if (!fc) return null
  for (const f of fc.features) {
    const [w, s, e, n] = f.bbox
    if (lng < w || lng > e || lat < s || lat > n) continue
    if (f.geometry.coordinates.some((poly) => inRing(lng, lat, poly[0]))) return f.properties.name
  }
  return null
}

// Batas [[selatan, barat], [utara, timur]] untuk satu atau beberapa provinsi.
export function boundsOf(fc, names) {
  const fs = fc?.features.filter((f) => names.includes(f.properties.name)) || []
  if (!fs.length) return null
  const b = fs.reduce((a, f) => [Math.min(a[0], f.bbox[0]), Math.min(a[1], f.bbox[1]), Math.max(a[2], f.bbox[2]), Math.max(a[3], f.bbox[3])], [180, 90, -180, -90])
  return [[b[1], b[0]], [b[3], b[2]]]
}
