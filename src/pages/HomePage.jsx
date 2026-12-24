import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, MapPin, Search, Plus, Minus, Maximize2, X, FileText, ShieldCheck, HandHeart, CalendarDays } from 'lucide-react'
import { useData } from '../store/DataContext'
import Button from '../components/ui/Button'
import Photo, { PhotoCredit } from '../components/ui/Photo'
import SeverityGlyph from '../components/ui/SeverityGlyph'
import { StatusBadge, RecordSeverity, SampleTag } from '../components/ui/Badge'
import { markerKind } from '../lib/markerShapes'
// Leaflet hanya dimuat saat bagian peta akan tampil, agar hero muncul lebih cepat.
const IncidentMap = lazy(() => import('../components/map/IncidentMap'))
import { STATUS_CLASSES } from '../lib/markerShapes'
import { loadProvinces, boundsOf } from '../lib/geo'
import WalkStory from '../components/story/WalkStory'
import { PHOTOS } from '../config/media'
import { COAST_PATH, GEO, project } from '../data/indonesiaGeo'
import { getStats, isVerified, isVisibleOnMap } from '../lib/selectors'
import { SEVERITY, STATUS, PROVINCES } from '../lib/constants'
import { fmtDate, fmtNumber } from '../lib/format'
import { useCountUp } from '../lib/useCountUp'
import { photoSrc } from '../lib/security'
import { shouldPlayIntro, onIntroDone } from '../lib/intro'

// true setelah intro selesai (atau langsung bila intro tidak diputar).
function useIntroReady() {
  const [ready, setReady] = useState(() => !shouldPlayIntro())
  useEffect(() => onIntroDone(() => setReady(true)), [])
  return ready
}

/* Peta kecil penunjuk letak: garis pantai Indonesia dengan satu titik. Dipakai di hero
   (letak foto) dan sebagai gambar kecil laporan yang tidak memiliki foto. */
function Locator({ lat, lng, span = 0, className = '', tone = 'ink' }) {
  const [x, y] = project(lat, lng)
  const vb = span ? [x - span, y - span * 0.75, span * 2, span * 1.5] : [0, 0, GEO.width, GEO.height]
  const scale = vb[2] / GEO.width
  return (
    <svg viewBox={vb.join(' ')} className={className} aria-hidden="true">
      <path d={COAST_PATH} style={{ fill: tone === 'light' ? 'rgba(245,242,233,.16)' : 'rgb(var(--ink) / .12)', stroke: tone === 'light' ? 'rgba(245,242,233,.7)' : 'rgb(var(--ink) / .5)' }} strokeWidth={0.8 * scale} />
      <circle cx={x} cy={y} r={7 * scale} fill="none" stroke="#C66B4E" strokeWidth={1.2 * scale} opacity=".6" />
      <circle cx={x} cy={y} r={3.2 * scale} fill="#C66B4E" />
    </svg>
  )
}

/* Sebaran titik laporan di garis pantai Indonesia, dari data prototipe (bukan lokasi foto). */
function ArchipelagoPoints({ records }) {
  return (
    <svg viewBox={`0 0 ${GEO.width} ${GEO.height}`} className="w-full" aria-hidden="true">
      <path d={COAST_PATH} fill="rgba(245,242,233,.14)" stroke="rgba(245,242,233,.6)" strokeWidth="0.8" />
      {records.map((r) => {
        const [x, y] = project(r.latitude, r.longitude)
        return <circle key={r.id} cx={x} cy={y} r="4.2" fill={markerKind(r) === 'pending' ? '#F5F2E9' : SEVERITY[markerKind(r)].color} stroke="rgba(29,32,28,.8)" strokeWidth="1" />
      })}
    </svg>
  )
}

/* A. Hero editorial.
   Foto asli tidak diubah: hanya dipotong lewat object-position agar anak berbaju biru dan
   perempuan berkerudung merah menjadi pusat gambar. Teks berada di kolom arang tersendiri,
   sehingga tidak ada judul yang menutupi wajah dan bayangan cukup tipis di sambungan saja. */
function Hero({ visible }) {
  const ready = useIntroReady()
  const rise = ready ? 'ta-rise' : 'opacity-0'
  return (
    <section aria-labelledby="hero-judul" className="theme-deep relative isolate grid bg-charcoal lg:min-h-[min(84vh,780px)] lg:grid-cols-12">
      <figure className="relative h-[52vh] min-h-[300px] lg:order-2 lg:col-span-7 lg:h-auto">
        <Photo
          photo={PHOTOS.heroWater}
          priority
          sizes="(min-width:1024px) 60vw, 100vw"
          className="absolute inset-0"
          imgClassName="object-[56%_30%] lg:object-[72%_35%] xl:object-[100%_35%]"
          overlay={<div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(37,40,36,.9),rgba(37,40,36,0)_28%)] lg:bg-[linear-gradient(90deg,rgba(37,40,36,.75),rgba(37,40,36,0)_18%)]" />}
        />
        <figcaption className="absolute bottom-3 right-4 text-right lg:bottom-5 lg:right-6">
          <span className="block text-2xs text-[#F5F2E9]/80">{PHOTOS.heroWater.caption}</span>
          <PhotoCredit photo={PHOTOS.heroWater} />
        </figcaption>
      </figure>

      <div className="flex flex-col justify-between gap-12 px-5 pb-12 pt-8 sm:px-8 lg:order-1 lg:col-span-5 lg:py-16 lg:pl-[max(2rem,calc((100vw-1240px)/2+2rem))] lg:pr-12">
        <div className="lg:mt-auto">
          <p className={`${rise} eyebrow`}>Bersama untuk akses air bersih</p>
          <h1 id="hero-judul" className={`${rise} mt-5 text-[2.5rem] leading-[1.03] [animation-delay:100ms] sm:text-[3.25rem] xl:text-[3.75rem]`}>
            Air Bersih Seharusnya Bukan Sebuah Kemewahan.
          </h1>
          <p className={`${rise} mt-5 max-w-[30rem] text-base leading-relaxed text-ink-soft [animation-delay:200ms] sm:text-[1.0625rem]`}>
            Setiap laporan adalah langkah untuk membuka akses air bersih bagi masyarakat di wilayah yang masih terabaikan.
          </p>
          <div className={`${rise} mt-8 flex flex-wrap gap-3 [animation-delay:300ms]`}>
            <Button to="/lapor" size="lg" variant="light" iconRight={ArrowRight}>Laporkan Wilayah</Button>
            <Button to="/peta" size="lg" variant="outline" iconRight={MapPin}>Jelajahi Peta</Button>
          </div>
        </div>
        {/* Elemen geografis halus: sebaran titik laporan dari data prototipe */}
        <div className={`${rise} hidden max-w-[260px] [animation-delay:500ms] lg:block`}>
          <ArchipelagoPoints records={visible} />
          <p className="mt-2 flex justify-between gap-3 border-t border-[#F5F2E9]/20 pt-2 text-2xs text-ink-faint">
            <span>{visible.length} titik laporan</span><span>Data simulasi</span>
          </p>
        </div>
      </div>
    </section>
  )
}

/* C. Angka dampak: tipografi besar, dipisah garis, bukan kartu dasbor */
function Figure({ icon: Icon, value, label, note }) {
  const [v, ref] = useCountUp(value)
  return (
    <div ref={ref} className="flex flex-col gap-3 px-4 py-7 first:pl-0 sm:flex-row sm:gap-4 lg:px-8 [&:nth-child(3)]:pl-0 lg:[&:nth-child(3)]:pl-8">
      <Icon className="mt-1.5 h-6 w-6 shrink-0 text-ink-soft" strokeWidth={1.4} aria-hidden />
      <div>
        <p className="serif-num text-[2.5rem] leading-none text-ink sm:text-5xl">{fmtNumber(v)}</p>
        <p className="mt-2 text-sm font-medium text-ink">{label}</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-faint">{note}</p>
      </div>
    </div>
  )
}

function Figures({ locations, visible, stats }) {
  const regencies = new Set(visible.map((r) => `${r.province}|${r.regency}`)).size
  const followed = locations.filter((r) => ['assistance_planning', 'completed'].includes(r.verificationStatus)).length
  return (
    <section aria-labelledby="angka" className="border-b border-line bg-paper">
      <h2 id="angka" className="sr-only">Angka dampak</h2>
      <div className="page">
        <div className="grid grid-cols-2 lg:grid-cols-4 [&>*:nth-child(even)]:border-l [&>*:nth-child(n+3)]:border-t [&>*]:border-line lg:[&>*:nth-child(n+2)]:border-l lg:[&>*:nth-child(n+3)]:border-t-0">
          <Figure icon={FileText} value={stats.total} label="Total laporan diterima" note="Termasuk yang belum terverifikasi." />
          <Figure icon={MapPin} value={regencies} label="Wilayah terdampak" note={`Kabupaten/kota di ${new Set(visible.map((r) => r.province)).size} provinsi.`} />
          <Figure icon={ShieldCheck} value={stats.verified} label="Laporan terverifikasi" note="Sudah diperiksa admin." />
          <Figure icon={HandHeart} value={followed} label="Ditindaklanjuti" note="Dalam perencanaan bantuan atau selesai." />
        </div>
        <p className="flex items-center gap-2 border-t border-line py-3 text-xs text-ink-faint"><SampleTag /> Angka dihitung langsung dari dataset prototipe, bukan statistik nasional.</p>
      </div>
    </section>
  )
}

/* D + E. Peta krisis dan laporan warga terbaru */
const STATUS_OPTIONS = ['pending', 'under_review', 'verified', 'assistance_planning', 'completed']

function ReportThumb({ r }) {
  const src = photoSrc(r.photos?.[0])
  if (src) return <img src={src} alt="" className="h-full w-full object-cover" />
  return <Locator lat={r.latitude} lng={r.longitude} span={70} className="h-full w-full bg-raised" />
}

function RecentList({ records, onPick }) {
  return (
    <ol className="divide-y divide-line">
      {records.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onPick(r)} className="group grid w-full grid-cols-[4.5rem_1fr] gap-4 py-4 text-left">
            <span className="block h-[4.5rem] overflow-hidden rounded-sm border border-line" title={r.photos?.length ? 'Foto dari pelapor' : 'Belum ada foto; peta letak lokasi'}>
              <ReportThumb r={r} />
            </span>
            <span className="min-w-0">
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-medium leading-snug text-ink group-hover:underline">{r.name}, {r.regency}</span>
                <StatusBadge status={r.verificationStatus} size="sm" />
              </span>
              <span className="mt-1 flex items-center gap-1.5 text-xs text-ink-faint"><CalendarDays className="h-3 w-3" aria-hidden />{fmtDate(r.reportDate)}</span>
              <span className="mt-1.5 line-clamp-2 block text-[0.8125rem] leading-snug text-ink-soft">{r.description}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function Selected({ r, onClose }) {
  return (
    <div className="animate-fade-in" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="tnum text-xs text-ink-faint">{r.id}</p>
          <h3 id="home-detail" className="mt-1 font-serif text-2xl font-normal leading-tight">{r.name}</h3>
          <p className="mt-1 text-sm text-ink-soft">{r.regency}, {r.province}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Kembali ke laporan terbaru" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-ink-soft hover:text-ink"><X className="h-4 w-4" aria-hidden /></button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2"><StatusBadge status={r.verificationStatus} size="sm" /><RecordSeverity record={r} size="sm" /></div>
      <p className="mt-4 text-sm leading-relaxed text-ink">{r.description}</p>
      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden border-y border-line text-sm">
        <div className="py-3"><dt className="text-xs text-ink-faint">Dilaporkan</dt><dd className="mt-0.5 text-ink">{fmtDate(r.reportDate)}</dd></div>
        <div className="py-3"><dt className="text-xs text-ink-faint">Warga terdampak</dt><dd className="tnum mt-0.5 text-ink">{fmtNumber(r.affectedPopulation)} jiwa</dd></div>
      </dl>
      {photoSrc(r.photos?.[0]) && <img src={photoSrc(r.photos[0])} alt={`Foto bukti dari pelapor untuk ${r.name}`} className="mt-4 aspect-[4/3] w-full rounded-sm object-cover" />}
      <Link to={`/peta?lokasi=${r.id}`} className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
        Buka penilaian lengkap <ArrowUpRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  )
}

function CrisisMap({ visible }) {
  const navigate = useNavigate()
  const [map, setMap] = useState(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [province, setProvince] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const provinces = useMemo(() => PROVINCES.filter((p) => visible.some((r) => r.province === p)), [visible])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return visible.filter((r) =>
      (!status || r.verificationStatus === status) &&
      (!province || r.province === province) &&
      (!q || `${r.name} ${r.regency} ${r.province} ${r.id}`.toLowerCase().includes(q)))
  }, [visible, query, status, province])
  const recent = useMemo(() => [...shown].sort((a, b) => b.reportDate.localeCompare(a.reportDate)).slice(0, 4), [shown])
  const selected = shown.find((r) => r.id === selectedId) || null
  const pick = (r) => { setSelectedId(r.id); map?.flyTo([r.latitude, r.longitude], Math.max(map.getZoom(), 8), { duration: 0.8 }) }
  const fitAll = () => {
    if (!map || !shown.length) return
    map.flyToBounds(shown.map((r) => [r.latitude, r.longitude]), { padding: [40, 40], maxZoom: 9, duration: 0.8 })
  }
  // Filter wilayah langsung membingkai ulang peta
  useEffect(() => {
    if (province && map) {
      loadProvinces().then((g) => { const b = boundsOf(g, [province]); if (b) map.flyToBounds(b, { padding: [30, 30], duration: 0.8 }); else fitAll() }, fitAll)
    } else if (query) fitAll()
  }, [province, query]) // eslint-disable-line react-hooks/exhaustive-deps
  const counts = { verified: shown.filter(isVerified).length }

  return (
    <section aria-labelledby="peta-krisis" className="bg-paper">
      <div className="mx-auto grid max-w-[1440px] lg:min-h-[640px] lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)_minmax(0,24rem)]">
        {/* Teks pengantar */}
        <div className="page flex flex-col justify-between gap-10 py-12 lg:px-10 lg:py-14 xl:pl-14">
          <div>
            <p className="eyebrow">Peta krisis</p>
            <h2 id="peta-krisis" className="mt-5 text-[2.25rem] leading-[1.08] sm:text-[2.75rem]">Temukan wilayah yang membutuhkan bantuan</h2>
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink-soft">
              Setiap titik adalah laporan warga. Penanda menunjukkan sampai mana laporan diproses, dari menunggu verifikasi hingga ditindaklanjuti. Klik provinsi atau titik untuk melihat rinciannya.
            </p>
            <Button to="/peta" className="mt-8" iconRight={ArrowRight}>Buka Peta Lengkap</Button>
          </div>
          <ul className="space-y-2 text-sm text-ink-soft" aria-label="Legenda penanda">
            {Object.entries(STATUS_CLASSES).map(([k, c]) => <li key={k} className="flex items-center gap-2.5"><SeverityGlyph kind={k} size={16} />{c.label}</li>)}
          </ul>
        </div>

        {/* Peta */}
        <div className="relative h-[460px] border-y border-line sm:h-[540px] lg:h-auto lg:border-x lg:border-y-0">
<Suspense fallback={<div className="absolute inset-0 grid place-items-center bg-[#1d2a2a] text-xs text-[#F5F2E9]/70" role="status">Memuat peta…</div>}>
          <IncidentMap
            records={shown}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id)}
            onReady={setMap}
            basemap="satellite"
            overlays={['labels']}
            symbology="status"
            provinces="outline"
            highlightProvinces={province ? [province] : []}
            onProvinceClick={(p) => setProvince((cur) => (cur === p ? '' : p))}
            className="absolute inset-0"
            noticeClassName="left-3 right-3 bottom-10"
          />
          </Suspense>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="absolute inset-x-3 top-3 z-[500] flex flex-wrap gap-2">
            <label className="relative min-w-[11rem] flex-1 sm:max-w-[16rem]">
              <span className="sr-only">Cari wilayah</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari wilayah…" className="h-10 w-full rounded border border-line bg-ivory pl-9 pr-3 text-sm text-ink shadow-float placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-aqua/30" />
            </label>
            <label>
              <span className="sr-only">Filter status laporan</span>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="field !h-10 !w-auto !py-0 shadow-float">
                <option value="">Semua status</option>
                {STATUS_OPTIONS.map((k) => <option key={k} value={k}>{STATUS[k].label}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter provinsi</span>
              <select value={province} onChange={(e) => setProvince(e.target.value)} className="field !h-10 !w-auto max-w-[12rem] !py-0 shadow-float">
                <option value="">Semua provinsi</option>
                {provinces.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
          </form>
          <div className="absolute right-3 top-[4.25rem] z-[500] flex flex-col overflow-hidden rounded border border-line bg-ivory shadow-float sm:top-3">
            <button type="button" onClick={() => map?.zoomIn()} aria-label="Perbesar peta" className="grid h-9 w-9 place-items-center text-ink hover:bg-raised"><Plus className="h-4 w-4" aria-hidden /></button>
            <button type="button" onClick={() => map?.zoomOut()} aria-label="Perkecil peta" className="grid h-9 w-9 place-items-center border-t border-line text-ink hover:bg-raised"><Minus className="h-4 w-4" aria-hidden /></button>
            <button type="button" onClick={fitAll} aria-label="Tampilkan semua titik" className="grid h-9 w-9 place-items-center border-t border-line text-ink hover:bg-raised"><Maximize2 className="h-4 w-4" aria-hidden /></button>
          </div>
          <p className="absolute bottom-7 left-3 z-[500] rounded-sm bg-ivory/95 px-2.5 py-1.5 text-xs text-ink shadow-float" aria-live="polite">
            <span className="tnum font-medium">{shown.length}</span> laporan, <span className="tnum">{counts.verified}</span> terverifikasi
          </p>
        </div>

        {/* Panel samping: laporan terbaru atau laporan terpilih */}
        <div className="page py-10 lg:px-8 lg:py-10">
          {selected ? (
            <Selected r={selected} onClose={() => setSelectedId(null)} />
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-serif text-2xl font-normal">Laporan terbaru</h3>
                <button type="button" onClick={() => navigate('/peta')} className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink">Lihat semua <ArrowRight className="h-3.5 w-3.5" aria-hidden /></button>
              </div>
              {recent.length ? (
                <RecentList records={recent} onPick={pick} />
              ) : (
                <p className="mt-6 text-sm text-ink-soft">Tidak ada laporan yang cocok. <button type="button" className="underline underline-offset-4" onClick={() => { setQuery(''); setStatus(''); setProvince('') }}>Atur ulang filter</button></p>
              )}
              <p className="mt-2 text-xs text-ink-faint">Pilih laporan atau titik di peta untuk melihat rinciannya.</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

/* F. Cara kerja: tiga langkah berurutan dengan ilustrasi garis */
const IL = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }
function IlloFind() {
  return (
    <svg viewBox="0 0 160 112" className="h-28 w-auto text-ink" aria-hidden>
      <path {...IL} d="M18 30l38-12 46 12 40-12v66l-40 12-46-12-38 12z" />
      <path {...IL} d="M56 18v66M102 30v66" opacity=".5" />
      <path {...IL} d="M26 58c12-6 22 4 34-2s20-10 32-2 24 4 40-4" opacity=".45" strokeDasharray="2 4" />
      <path d="M100 22c-8 0-14 6-14 13 0 10 14 25 14 25s14-15 14-25c0-7-6-13-14-13z" fill="#C66B4E" />
      <circle cx="100" cy="35" r="4.5" fill="#F5F2E9" />
    </svg>
  )
}
function IlloSend() {
  return (
    <svg viewBox="0 0 160 112" className="h-28 w-auto text-ink" aria-hidden>
      <rect {...IL} x="56" y="6" width="48" height="98" rx="8" />
      <path {...IL} d="M74 13h12" />
      <rect x="62" y="22" width="36" height="34" rx="2" fill="#78866B" opacity=".25" />
      <path {...IL} d="M62 40c8-4 14 2 22-2s10-4 14-2" opacity=".6" />
      <path d="M80 26c-4.5 0-8 3.4-8 7.5 0 5.6 8 13.5 8 13.5s8-7.9 8-13.5c0-4.1-3.5-7.5-8-7.5z" fill="#C66B4E" />
      <path {...IL} d="M64 64h32M64 71h24M64 78h28" opacity=".55" />
      <rect x="64" y="86" width="32" height="9" rx="2" fill="#203B32" />
    </svg>
  )
}
function IlloTrack() {
  return (
    <svg viewBox="0 0 160 112" className="h-28 w-auto text-ink" aria-hidden>
      <rect {...IL} x="46" y="12" width="68" height="92" rx="4" />
      <rect {...IL} x="66" y="6" width="28" height="12" rx="3" />
      {[34, 52, 70].map((y, i) => (
        <g key={y}>
          <path {...IL} d={`M56 ${y}l4 4 8-8`} stroke={i < 2 ? '#203B32' : 'currentColor'} opacity={i < 2 ? 1 : 0.35} />
          <path {...IL} d={`M74 ${y}h28`} opacity=".55" />
        </g>
      ))}
      <circle cx="108" cy="86" r="16" fill="#203B32" />
      <path d="M100 86l5.5 5.5 10-10" fill="none" stroke="#F5F2E9" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
const STEPS = [
  { title: 'Temukan wilayah yang membutuhkan bantuan.', body: 'Jelajahi peta atau cari daerah yang terdampak di sekitar Anda.', Illo: IlloFind, to: '/peta', cta: 'Buka peta' },
  { title: 'Kirim laporan beserta informasi lokasi.', body: 'Pilih titik di peta, jelaskan kondisi air, dan lampirkan foto bila ada.', Illo: IlloSend, to: '/lapor', cta: 'Buat laporan' },
  { title: 'Pantau proses verifikasi dan tindak lanjut.', body: 'Lacak status dengan nomor laporan, dari Menunggu hingga Bantuan selesai.', Illo: IlloTrack, to: '/lapor?tab=lacak', cta: 'Lacak laporan' },
]
function HowItWorks() {
  return (
    <section aria-labelledby="cara-kerja" className="border-t border-line bg-ivory">
      <div className="page grid gap-12 py-20 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-3" data-reveal>
          <p className="eyebrow">Cara kerja</p>
          <h2 id="cara-kerja" className="mt-5 text-[2.25rem] leading-[1.08]">Sederhana, namun berdampak besar.</h2>
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-soft">Tidak ada laporan yang otomatis terverifikasi. Setiap tahap tercatat dan terbuka untuk dilacak.</p>
        </div>
        <ol className="grid gap-10 sm:grid-cols-3 sm:gap-6 lg:col-span-9">
          {STEPS.map(({ title, body, Illo, to, cta }, i) => (
            <li key={title} className="relative flex flex-col" data-reveal data-reveal-delay={i * 120}>
              <Illo />
              {i < STEPS.length - 1 && <ArrowRight className="absolute right-0 top-12 hidden h-5 w-5 text-ink-faint sm:block lg:-right-2" strokeWidth={1.3} aria-hidden />}
              <div className="mt-6 flex gap-3">
                <span className="tnum grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-medium text-paper">{i + 1}</span>
                <div>
                  <h3 className="font-serif text-xl font-normal leading-snug">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>
                  <Link to={to} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink">{cta}</Link>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* G. Cerita dampak manusia */
function HumanStory() {
  return (
    <section aria-labelledby="cerita" className="bg-paper">
      <div className="page grid gap-10 py-20 lg:grid-cols-12 lg:gap-16 lg:py-28">
        <figure className="lg:col-span-7" data-reveal>
          <div className="ta-zoom relative aspect-[4/3] overflow-hidden rounded-sm sm:aspect-[16/11]">
            <Photo photo={PHOTOS.wairinding} sizes="(min-width:1024px) 58vw, 100vw" className="absolute inset-0" />
          </div>
          <figcaption className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-ink-faint">
            <span>{PHOTOS.wairinding.caption}. Foto ilustrasi lanskap, tidak terkait langsung dengan data simulasi.</span>
            <PhotoCredit photo={PHOTOS.wairinding} inverse={false} />
          </figcaption>
        </figure>
        <div className="flex flex-col justify-center lg:col-span-5" data-reveal data-reveal-delay="150">
          <p className="eyebrow">Di balik setiap titik</p>
          <h2 id="cerita" className="mt-5 text-[2.5rem] leading-[1.06] sm:text-[3.25rem]">Angka adalah keluarga yang menunggu air.</h2>
          <div className="mt-6 space-y-4 text-[1.0625rem] leading-[1.75] text-ink-soft">
            <p>Di banyak wilayah timur Indonesia, musim kemarau bisa berlangsung berbulan-bulan. Ketika sumur mengering, waktu yang seharusnya untuk sekolah dan bekerja habis di jalan menuju mata air.</p>
            <p>Peta membuat ketimpangan itu terlihat. Laporan warga memberinya nama, tempat, dan konteks, sehingga bantuan bisa diarahkan ke yang paling membutuhkan.</p>
          </div>
          <Link to="/edukasi" className="mt-8 inline-flex items-center gap-1.5 self-start text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">Baca kisah dan panduan air bersih <ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </div>
    </section>
  )
}

function SDGs() {
  return (
    <section aria-labelledby="tpb" className="theme-light border-t border-line bg-paper">
      <div className="page grid gap-12 py-20 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-4" data-reveal>
          <p className="eyebrow">TPB/SDGs</p>
          <h2 id="tpb" className="mt-5 text-[2.25rem] leading-[1.08]">Tujuan proyek, bukan indikator resmi</h2>
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink-soft">TitikAir mendukung TPB/SDGs dengan data komunitas. Indikator resmi diukur BPS dan dilaporkan global melalui WHO/UNICEF JMP.</p>
        </div>
        <dl data-reveal data-reveal-delay="120" className="divide-y divide-line border-y border-line lg:col-span-8">
          {[
            ['1.4.1', 'Proporsi penduduk yang tinggal di rumah tangga dengan akses terhadap layanan dasar.', 'Menandai komunitas yang belum terjangkau layanan dasar air.'],
            ['6.1', 'Pada 2030, mencapai akses universal dan merata terhadap air minum yang aman dan terjangkau bagi semua.', 'Memetakan ketimpangan akses agar bantuan lebih merata.'],
            ['6.1.1', 'Proporsi penduduk yang menggunakan layanan air minum yang dikelola secara aman.', 'Data lapangan pelengkap; tidak menggantikan pengukuran resmi.'],
          ].map(([code, official, ours]) => (
            <div key={code} className="grid gap-3 py-6 sm:grid-cols-[6rem_1fr_1fr] sm:gap-6">
              <dt className="serif-num text-3xl text-ink">{code}</dt>
              <dd className="text-sm leading-relaxed text-ink"><span className="mb-1 block text-xs uppercase tracking-[0.12em] text-ink-faint">Indikator resmi</span>{official}</dd>
              <dd className="text-sm leading-relaxed text-ink-soft"><span className="mb-1 block text-xs uppercase tracking-[0.12em] text-ink-faint">Kontribusi TitikAir</span>{ours}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function Pancasila() {
  const others = [
    ['Sila 2', 'Kemanusiaan yang adil dan beradab', 'Penilaian hanya menimbang kondisi air, tidak pernah perilaku warga.'],
    ['Sila 3', 'Persatuan Indonesia', 'Desa di Sumba dan kota di Jawa tampil di peta yang sama, dengan ukuran yang sama.'],
    ['Sila 4', 'Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan', 'Laporan datang dari warga; rekomendasi diputuskan lewat musyawarah desa.'],
  ]
  return (
    <section aria-labelledby="pancasila" className="border-t border-line bg-paper">
      <div className="page py-20 lg:py-28">
        <p className="eyebrow">Nilai Pancasila</p>
        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <blockquote className="lg:col-span-8" data-reveal>
            <p id="pancasila" className="font-serif text-[2.5rem] leading-[1.05] text-ink sm:text-[4rem]">Keadilan sosial bagi seluruh rakyat Indonesia.</p>
            <footer className="mt-4 text-sm text-ink-faint">Sila kelima</footer>
          </blockquote>
          <p className="text-[0.9375rem] leading-relaxed text-ink-soft lg:col-span-4">Bantuan mengikuti kebutuhan, bukan kedekatan dengan pusat kota. Data terbuka dan penilaian transparan membuat wilayah terpencil terlihat dan diprioritaskan lebih dulu.</p>
        </div>
        <dl data-reveal data-reveal-delay="150" className="mt-14 grid border-t border-line md:grid-cols-3 md:divide-x md:divide-line">
          {others.map(([n, t, b]) => (
            <div key={n} className="py-6 md:px-6 md:first:pl-0">
              <dt className="text-xs uppercase tracking-[0.12em] text-ink-faint">{n}</dt>
              <dd className="mt-2 font-serif text-lg leading-snug text-ink">{t}</dd>
              <dd className="mt-2 text-sm leading-relaxed text-ink-soft">{b}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* H. Ajakan akhir */
function ReportCTA() {
  return (
    <section aria-labelledby="ajakan" className="theme-deep relative isolate overflow-hidden bg-charcoal">
      <Photo photo={PHOTOS.sumbaHills} sizes="100vw" className="absolute inset-0 -z-10" overlay={<div className="absolute inset-0 bg-[rgba(29,32,28,.72)]" />} />
      <div className="page grid gap-10 py-24 lg:grid-cols-12 lg:items-end lg:py-32">
        <h2 id="ajakan" className="text-[2.5rem] leading-[1.05] sm:text-[3.75rem] lg:col-span-8" data-reveal>Mulai dari Satu Laporan. Buka Jalan untuk Perubahan.</h2>
        <div className="lg:col-span-4" data-reveal data-reveal-delay="120">
          <p className="text-[0.9375rem] leading-relaxed text-ink-soft">Laporan ditinjau admin sebelum tampil sebagai lokasi terverifikasi. Butuh sekitar 5 menit.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button to="/lapor" size="lg" variant="light" iconRight={ArrowRight}>Laporkan Kekurangan Air Bersih</Button>
            <Button to="/lapor?tab=lacak" size="lg" variant="outline">Lacak laporan</Button>
          </div>
        </div>
      </div>
      <PhotoCredit photo={PHOTOS.sumbaHills} className="absolute bottom-3 right-5" />
    </section>
  )
}

export default function HomePage() {
  const { locations } = useData()
  const visible = useMemo(() => locations.filter(isVisibleOnMap), [locations])
  const stats = useMemo(() => getStats(locations), [locations])
  return (
    <>
      <Hero visible={visible} />
      <Figures locations={locations} visible={visible} stats={stats} />
      <CrisisMap visible={visible} />
      <HowItWorks />
      <HumanStory />
      <WalkStory />
      <SDGs />
      <Pancasila />
      <ReportCTA />
    </>
  )
}
