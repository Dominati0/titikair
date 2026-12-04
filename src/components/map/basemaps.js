const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">kontributor OpenStreetMap</a>'
const ESRI = 'Esri, HERE, Garmin, USGS, NGA'
const ESRI_CANVAS = `Peta dasar &copy; Esri, HERE, Garmin, ${OSM}`
// Catatan: ubin CARTO kini mewajibkan kunci API (menampilkan "API KEY REQUIRED"),
// jadi peta dasar memakai layanan ubin Esri yang masih terbuka.

// Peta dasar (pilih satu).
export const BASEMAPS = {
  light: {
    label: 'Terang',
    hint: 'Biru muda yang bersih, penanda mudah dibaca',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: ESRI_CANVAS,
    className: 'ta-tint-light',
    maxNativeZoom: 16,
  },
  dark: {
    label: 'Biru tua',
    hint: 'Kontras tinggi untuk presentasi',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: ESRI_CANVAS,
    className: 'ta-tint',
    maxNativeZoom: 16,
    dark: true,
  },
  terrain: {
    label: 'Medan',
    hint: 'Warna alami, sungai, dan kontur',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: `Peta &copy; ${ESRI}`,
  },
  satellite: {
    label: 'Satelit',
    hint: 'Citra udara',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Citra &copy; Esri, Maxar, Earthstar Geographics',
    dark: true,
  },
}

// Lapisan tambahan (boleh lebih dari satu). `onlyOn` membatasi ke peta dasar tertentu.
export const OVERLAYS = {
  relief: {
    label: 'Relief medan',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Relief &copy; Esri',
    className: 'ta-relief',
    zIndex: 2,
    opacity: 0.35,
    onlyOn: ['dark', 'light'],
  },
  boundaries: {
    label: 'Batas wilayah',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places_Alternate/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Batas &copy; Esri',
    zIndex: 3,
    opacity: 0.6,
  },
  labels: {
    label: 'Nama tempat',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    urls: { light: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}' },
    attribution: 'Label &copy; Esri',
    className: 'ta-labels',
    maxNativeZoom: 16,
    zIndex: 4,
    onlyOn: ['light', 'dark', 'satellite'],
  },
}

export const DEFAULT_OVERLAYS = ['labels']
