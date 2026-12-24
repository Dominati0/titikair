import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, MapPin, Copy, ImagePlus, LocateFixed, Map as MapIcon, Search, Send, Trash2, AlertTriangle, SearchX, PencilLine, Mail, Loader2 } from 'lucide-react'
import { useData } from '../store/DataContext'
import Button from '../components/ui/Button'
import Field from '../components/ui/Field'
import PageHero from '../components/ui/PageHero'
import EmptyState from '../components/ui/EmptyState'
import { SeverityBadge, StatusBadge } from '../components/ui/Badge'
import AssessmentBreakdown from '../components/shared/AssessmentBreakdown'
import StatusTimeline from '../components/shared/StatusTimeline'
import { StatusNote, StatusGuide } from '../components/shared/StatusInfo'
import CoordinatePicker from '../components/shared/CoordinatePicker'
import { PARAMETERS, assess, populationBand } from '../lib/assessment'
import { CAUSES, INDONESIA_BOUNDS, PROVINCES, SEVERITY, WATER_SOURCES } from '../lib/constants'
import { fmtCoord, fmtDate, fmtNumber } from '../lib/format'
import { compressImage } from '../lib/image'
import { playChime } from '../lib/sound'
import { loadProvinces, provinceAt } from '../lib/geo'
import { sendReportToTeam } from '../lib/notify'
import { LIMITS, photoSrc, sanitizeMyReports } from '../lib/security'

const MY_REPORTS = 'titikair:laporan-saya'
const STEPS = ['Lokasi', 'Kondisi air', 'Cerita dan kirim']
const MAX_PHOTOS = 4
const MIN_STORY = 20

// Pertanyaan dalam bahasa sehari-hari untuk tiap parameter penilaian.
const QUESTIONS = {
  availability: 'Seberapa sering air tersedia?',
  distance: 'Seberapa jauh sumber air dari rumah?',
  quality: 'Bagaimana kondisi airnya?',
  frequency: 'Seberapa sering warga kekurangan air?',
  infrastructure: 'Bagaimana kondisi sarana air (sumur, pipa, tandon)?',
}

// "Masalah utama" tidak lagi ditanyakan: diambil dari jawaban paling berat.
const PROBLEM_OF = { availability: 'scarcity', quality: 'quality', distance: 'access', frequency: 'reliability', infrastructure: 'reliability' }
function deriveProblem(a) {
  let best = 'availability'
  for (const k of ['availability', 'quality', 'distance', 'frequency', 'infrastructure']) if (Number(a[k]) > Number(a[best])) best = k
  return PROBLEM_OF[best]
}

const EMPTY = {
  name: '', province: '', regency: '', latitude: '', longitude: '',
  waterSource: '', primaryCause: '', affectedPopulation: '',
  assessment: { availability: '', distance: '', quality: '', frequency: '', infrastructure: '' },
  photos: [], description: '', reporter: '', consent: false,
}

function validate(step, f) {
  const e = {}
  if (step === 0) {
    const la = Number(f.latitude)
    const lo = Number(f.longitude)
    if (f.latitude === '' || f.longitude === '') e.coords = 'Tentukan titik lokasi: ketuk peta atau tekan Gunakan lokasi saya.'
    else if (!(la >= INDONESIA_BOUNDS.south && la <= INDONESIA_BOUNDS.north && lo >= INDONESIA_BOUNDS.west && lo <= INDONESIA_BOUNDS.east))
      e.coords = 'Titik berada di luar wilayah Indonesia. Pilih titik di daratan Indonesia.'
    if (f.name.trim().length < 3) e.name = 'Tulis nama desa, dusun, atau wilayah (minimal 3 huruf).'
    if (!f.province) e.province = 'Pilih provinsi.'
    if (f.regency.trim().length < 3) e.regency = 'Tulis nama kabupaten atau kota.'
  }
  if (step === 1) {
    if (!f.waterSource) e.waterSource = 'Pilih sumber air yang paling sering dipakai.'
    PARAMETERS.filter((p) => !p.derived).forEach((p) => { if (f.assessment[p.key] === '') e[p.key] = 'Pilih salah satu jawaban.' })
    const n = Number(f.affectedPopulation)
    if (!Number.isInteger(n) || n < 1) e.affectedPopulation = 'Isi perkiraan jumlah warga terdampak dengan angka bulat.'
    else if (n > 200000) e.affectedPopulation = 'Angka terlalu besar untuk satu lokasi. Pecah menjadi beberapa laporan per desa.'
  }
  if (step === 2) {
    if (f.description.trim().length < MIN_STORY) e.description = `Ceritakan kondisinya minimal ${MIN_STORY} karakter (saat ini ${f.description.trim().length}).`
    if (!f.consent) e.consent = 'Centang persetujuan untuk mengirim laporan.'
  }
  return e
}

function Stepper({ step, onJump, maxReached }) {
  return (
    <nav aria-label="Langkah laporan">
      <p className="text-sm text-ink-soft sm:hidden">
        <span className="font-medium text-ink">Langkah {step + 1} dari {STEPS.length}:</span> {STEPS[step]}
      </p>
      <ol className="mt-2 flex gap-1.5 sm:mt-0 sm:gap-3">
        {STEPS.map((s, i) => {
          const done = i < step
          const current = i === step
          return (
            <li key={s} className="flex-1">
              <button type="button" disabled={i > maxReached} onClick={() => onJump(i)} aria-current={current ? 'step' : undefined} aria-label={`Langkah ${i + 1}: ${s}${done ? ', selesai' : ''}`} className="w-full text-left disabled:cursor-not-allowed">
                <span className={`block h-1 rounded-full transition-colors ${done || current ? 'bg-forest' : 'bg-ink/10'}`} />
                <span className={`mt-2 hidden items-center gap-1.5 text-sm sm:flex ${current ? 'font-medium text-ink' : done ? 'text-ink-soft' : 'text-ink-faint'}`}>
                  {done ? <Check className="h-3.5 w-3.5 text-sev-low" aria-hidden /> : <span className="tnum text-xs">{i + 1}</span>}
                  {s}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

// Pilihan tunggal berbentuk tombol yang mudah diketuk (radio di baliknya untuk aksesibilitas).
function Choice({ name, legend, options, value, onChange, error, required, hint, cols = 'sm:grid-cols-2' }) {
  return (
    <fieldset aria-invalid={error ? 'true' : undefined}>
      <legend className="mb-2 text-[0.9375rem] font-medium text-ink">
        {legend}{required ? <span className="ml-0.5 text-danger" aria-hidden>*</span> : <span className="ml-1.5 text-xs font-normal text-ink-faint">opsional</span>}
      </legend>
      {hint && <p className="-mt-1 mb-2 text-xs text-ink-faint">{hint}</p>}
      <div className={`grid gap-1.5 ${cols}`}>
        {options.map(([v, label]) => {
          const on = String(value) === String(v)
          return (
            <label key={v} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded border px-3 py-2 text-sm transition-colors ${on ? 'border-forest bg-forest/[.07] text-ink' : 'border-line bg-ivory text-ink-soft hover:border-ink/30'}`}>
              <input type="radio" name={name} value={v} checked={on} onChange={() => onChange(v)} className="h-4 w-4 shrink-0" />
              {label}
            </label>
          )
        })}
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </fieldset>
  )
}

// Saran wilayah dari laporan terdekat yang sudah ada (tanpa layanan geocoding).
function nearestKnown(locations, lat, lng) {
  let best = null
  let bestD = Infinity
  for (const r of locations) {
    const d = (r.latitude - lat) ** 2 + (r.longitude - lng) ** 2
    if (d < bestD) { bestD = d; best = r }
  }
  return best ? { record: best, deg: Math.sqrt(bestD) } : null
}

function ReportForm({ onDone }) {
  const { submitReport, locations } = useData()
  const [f, setF] = useState(EMPTY)
  const [step, setStep] = useState(0)
  const [maxReached, setMaxReached] = useState(0)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [geo, setGeo] = useState({ state: 'idle', msg: '' })
  const [autoFilled, setAutoFilled] = useState(false)
  const autoRef = useRef(false)
  const regencyTyped = useRef(false)
  const [photoMsg, setPhotoMsg] = useState('')
  const formRef = useRef(null)
  const headRef = useRef(null)
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const setA = (k, v) => setF((x) => ({ ...x, assessment: { ...x.assessment, [k]: v } }))
  const regencyOptions = useMemo(() => [...new Set(locations.filter((r) => !f.province || r.province === f.province).map((r) => r.regency))].sort(), [locations, f.province])

  const fullAssessment = { ...f.assessment, population: populationBand(f.affectedPopulation) }
  const assessmentComplete = PARAMETERS.filter((p) => !p.derived).every((p) => f.assessment[p.key] !== '')
  const preview = assessmentComplete ? assess(fullAssessment) : null
  const answered = PARAMETERS.filter((p) => !p.derived && f.assessment[p.key] !== '').length

  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    formRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    headRef.current?.focus({ preventScroll: true })
  }, [step])

  // Titik dipilih: provinsi diambil dari batas wilayah (geoBoundaries/OSM), kabupaten disarankan dari
  // laporan terdekat di provinsi yang sama. Hanya mengisi kolom yang masih kosong atau yang diisi otomatis.
  const [geoNote, setGeoNote] = useState('')
  const pickPoint = (la, lo) => {
    setF((x) => ({ ...x, latitude: la, longitude: lo }))
    setErrors((e) => ({ ...e, coords: undefined }))
    loadProvinces().then((fc) => {
      const prov = provinceAt(fc, la, lo)
      setGeoNote(prov ? '' : 'Titik ini tampak berada di laut atau di luar batas provinsi. Perbesar peta dan pastikan titik berada di daratan.')
      if (!prov) return
      setF((x) => {
        if (x.province && !autoRef.current) return x
        const near = nearestKnown(locations.filter((r) => r.province === prov), la, lo)
        autoRef.current = true
        setAutoFilled(true)
        return { ...x, province: prov, regency: near && near.deg < 0.5 && !regencyTyped.current ? near.record.regency : x.regency }
      })
    }, () => {})
  }

  const next = () => {
    const e = validate(step, f)
    setErrors(e)
    if (Object.keys(e).length) {
      // Bawa pengguna ke kesalahan pertama sesuai urutan di layar.
      setTimeout(() => {
        const el = formRef.current?.querySelector('[aria-invalid="true"], [role="alert"]')
        if (!el) return
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        const target = /INPUT|SELECT|TEXTAREA/.test(el.tagName) ? el : el.tagName === 'FIELDSET' ? el.querySelector('input') : null
        target?.focus({ preventScroll: true })
      }, 0)
      return
    }
    const n = step + 1
    setStep(n)
    setMaxReached((m) => Math.max(m, n))
  }
  const jump = (i) => { if (i <= maxReached) { setErrors({}); setStep(i) } }

  const locate = () => {
    if (!navigator.geolocation) return setGeo({ state: 'error', msg: 'Browser ini tidak mendukung deteksi lokasi. Ketuk titik di peta.' })
    setGeo({ state: 'loading', msg: '' })
    navigator.geolocation.getCurrentPosition(
      (p) => { pickPoint(Number(p.coords.latitude.toFixed(5)), Number(p.coords.longitude.toFixed(5))); setGeo({ state: 'ok', msg: `Lokasi ditemukan, akurasi sekitar ${Math.round(p.coords.accuracy)} m. Geser dengan mengetuk peta bila kurang tepat.` }) },
      (err) => setGeo({ state: 'error', msg: err.code === 1 ? 'Izin lokasi ditolak. Ketuk titik di peta sebagai gantinya.' : 'Lokasi tidak dapat ditentukan. Ketuk titik di peta.' }),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const addPhotos = async (files) => {
    setPhotoMsg('')
    const list = [...files]
    const room = MAX_PHOTOS - f.photos.length
    if (list.length > room) setPhotoMsg(`Maksimal ${MAX_PHOTOS} foto. ${list.length - room} foto tidak ditambahkan.`)
    const accepted = []
    for (const file of list.slice(0, room)) {
      if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') { setPhotoMsg(`${file.name} bukan file gambar.`); continue }
      if (file.size > LIMITS.photoBytes) { setPhotoMsg(`${file.name} lebih dari 10 MB.`); continue }
      try { accepted.push(await compressImage(file)) } catch (e) { setPhotoMsg(e.message) }
    }
    setF((x) => ({ ...x, photos: [...x.photos, ...accepted] }))
  }

  const submit = async () => {
    const e = validate(2, f)
    setErrors(e)
    if (Object.keys(e).length) return
    setSubmitting(true)
    setSubmitError('')
    try {
      const payload = {
        ...f,
        primaryProblem: deriveProblem(f.assessment),
        primaryCause: f.primaryCause || 'unknown',
        video: null,
        assessment: fullAssessment,
      }
      const id = await submitReport(payload)
      try {
        const mine = sanitizeMyReports(localStorage.getItem(MY_REPORTS) || '[]')
        localStorage.setItem(MY_REPORTS, JSON.stringify([id, ...mine.filter((x) => x !== id)].slice(0, LIMITS.myReports)))
      } catch { /* abaikan */ }
      playChime()
      onDone(id, { ...payload, id, severity: assess(fullAssessment).level })
    } catch (err) {
      setSubmitError(err?.code === 'rate' ? err.message : 'Laporan belum terkirim karena penyimpanan browser penuh. Hapus satu atau dua foto lalu kirim lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  const storyLen = f.description.trim().length

  return (
    <div ref={formRef} className="scroll-mt-20">
      <Stepper step={step} onJump={jump} maxReached={maxReached} />
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form noValidate onSubmit={(e) => { e.preventDefault(); step < 2 ? next() : submit() }} className="min-w-0">
          <h2 ref={headRef} tabIndex={-1} className="mb-6 text-[1.75rem] focus:outline-none">{['Di mana lokasinya?', 'Bagaimana kondisi airnya?', 'Ceritakan, lalu kirim'][step]}</h2>

          {step === 0 && (
            <div className="space-y-6">
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[0.9375rem] font-medium">Titik lokasi<span className="ml-0.5 text-danger" aria-hidden>*</span></p>
                  <Button size="sm" variant="secondary" icon={LocateFixed} onClick={locate} loading={geo.state === 'loading'}>Gunakan lokasi saya</Button>
                </div>
                <CoordinatePicker lat={f.latitude} lng={f.longitude} onPick={pickPoint} className="h-72 sm:h-80" />
                <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-soft" aria-live="polite">
                  <MapPin className="mt-px h-3.5 w-3.5 shrink-0 text-sev-low" aria-hidden />
                  <span>{f.latitude !== '' ? <>Titik dipilih: <span className="tnum font-medium text-ink">{fmtCoord(f.latitude, f.longitude)}</span>. Ketuk peta lagi untuk memindahkan.</> : 'Ketuk lokasi di peta, perbesar dulu agar tepat.'}</span>
                </p>
                {errors.coords && <p className="mt-1.5 text-xs font-medium text-danger" role="alert">{errors.coords}</p>}
                {geo.msg && <p className={`mt-1.5 text-xs ${geo.state === 'error' ? 'text-danger' : 'text-ink-faint'}`}>{geo.msg}</p>}
                {geoNote && <p className="mt-1.5 text-xs font-medium text-[#7A5310]" role="status">{geoNote}</p>}
              </div>
              <Field label="Nama desa, dusun, atau wilayah" required error={errors.name} hint="Contoh: Dusun Wairita, Desa Nanga">
                {(p) => <input {...p} className="field" maxLength={LIMITS.name} value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />}
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Provinsi" required error={errors.province}>
                  {(p) => (
                    <select {...p} className="field" value={f.province} onChange={(e) => { set({ province: e.target.value }); setAutoFilled(false); autoRef.current = false }}>
                      <option value="">Pilih provinsi</option>
                      {PROVINCES.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  )}
                </Field>
                <Field label="Kabupaten/kota" required error={errors.regency}>
                  {(p) => (
                    <>
                      <input {...p} className="field" maxLength={LIMITS.regency} list="daftar-kabupaten" value={f.regency} onChange={(e) => { set({ regency: e.target.value }); regencyTyped.current = !!e.target.value }} autoComplete="off" />
                      <datalist id="daftar-kabupaten">{regencyOptions.map((r) => <option key={r} value={r} />)}</datalist>
                    </>
                  )}
                </Field>
              </div>
              {autoFilled && <p className="-mt-3 text-xs text-ink-faint" aria-live="polite">Provinsi diisi dari batas wilayah pada titik yang dipilih; kabupaten disarankan dari laporan terdekat. Periksa kembali dan ubah bila keliru.</p>}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-7">
              <Choice name="waterSource" legend="Sumber air yang paling sering dipakai" required options={Object.entries(WATER_SOURCES)} value={f.waterSource} onChange={(v) => set({ waterSource: v })} error={errors.waterSource} cols="grid-cols-2 sm:grid-cols-3" />
              {PARAMETERS.filter((p) => !p.derived).map((p) => (
                <Choice key={p.key} name={p.key} legend={QUESTIONS[p.key] || p.label} required options={p.options.map((o, i) => [i, o])} value={f.assessment[p.key]} onChange={(v) => setA(p.key, v)} error={errors[p.key]} />
              ))}
              <Field label="Perkiraan jumlah warga terdampak" required error={errors.affectedPopulation} hint="Jumlah jiwa, bukan kepala keluarga. Perkiraan kasar tidak apa-apa.">
                {(p) => <input {...p} type="number" min="1" inputMode="numeric" className="field tnum sm:max-w-[12rem]" value={f.affectedPopulation} onChange={(e) => set({ affectedPopulation: e.target.value })} />}
              </Field>
              <Choice name="primaryCause" legend="Penyebab yang paling mungkin" options={Object.entries(CAUSES)} value={f.primaryCause} onChange={(v) => set({ primaryCause: v })} hint="Lewati bila belum tahu; admin dapat melengkapinya." cols="grid-cols-2 sm:grid-cols-3" />
              <p className="text-xs text-ink-faint lg:hidden" aria-live="polite">{preview ? `Penilaian awal: tingkat ${SEVERITY[preview.level].label.toLowerCase()} (indikatif, admin menetapkan tingkat akhir).` : `${answered} dari 5 pertanyaan kondisi terjawab.`}</p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <Field label="Ceritakan kondisinya" required error={errors.description} hint="Sejak kapan, siapa yang paling terdampak, apa yang sudah dicoba warga.">
                {(p) => (
                  <>
                    <textarea {...p} rows={5} maxLength={LIMITS.description} className="field resize-y" value={f.description} onChange={(e) => set({ description: e.target.value })} />
                    <p className={`mt-1 text-right text-2xs tnum ${storyLen >= MIN_STORY ? 'text-ink-faint' : 'text-ink-soft'}`}>{storyLen < MIN_STORY ? `${MIN_STORY - storyLen} karakter lagi` : `${storyLen} karakter`}</p>
                  </>
                )}
              </Field>
              <div>
                <p className="mb-1.5 text-[0.8125rem] font-semibold">Foto bukti <span className="font-normal text-ink-faint">(opsional, maksimal {MAX_PHOTOS})</span></p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {f.photos.map((ph, i) => (
                    <div key={i} className="relative overflow-hidden rounded-sm border border-line">
                      {photoSrc(ph) ? <img src={photoSrc(ph)} alt={`Foto bukti ${i + 1}`} className="aspect-square w-full object-cover" /> : null}
                      <button type="button" onClick={() => set({ photos: f.photos.filter((_, j) => j !== i) })} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded bg-ivory/95 text-danger shadow-float" aria-label={`Hapus foto ${i + 1}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {f.photos.length < MAX_PHOTOS && (
                    <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-sm border border-dashed border-ink/25 bg-ivory text-xs font-medium text-ink-soft hover:border-forest hover:text-ink focus-within:ring-2 focus-within:ring-forest/30">
                      <ImagePlus className="h-5 w-5" aria-hidden />
                      Tambah foto
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="sr-only" onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
                    </label>
                  )}
                </div>
                {photoMsg && <p className="mt-1.5 text-xs font-medium text-danger" role="alert">{photoMsg}</p>}
                <p className="mt-1.5 text-xs text-ink-faint">Foto dikecilkan otomatis. Hindari memotret wajah warga tanpa izin.</p>
              </div>
              <Field label="Kontak pelapor" hint="Opsional. Nomor atau email agar admin dapat mengonfirmasi. Tidak pernah ditampilkan di peta publik.">
                {(p) => <input {...p} className="field" maxLength={LIMITS.reporter} value={f.reporter} onChange={(e) => set({ reporter: e.target.value })} autoComplete="email" />}
              </Field>

              <div className="rounded-sm border border-line bg-ivory">
                <p className="border-b border-line px-4 py-2.5 text-xs font-medium text-ink-faint">Ringkasan laporan</p>
                <dl className="divide-y divide-line">
                  {[
                    ['Lokasi', `${f.name}, ${f.regency}, ${f.province}`, 0],
                    ['Kondisi', `${WATER_SOURCES[f.waterSource] || '—'}; ${fmtNumber(f.affectedPopulation)} jiwa terdampak${preview ? `; tingkat ${SEVERITY[preview.level].label.toLowerCase()} (indikatif)` : ''}`, 1],
                  ].map(([k, v, s]) => (
                    <div key={k} className="flex items-start gap-3 px-4 py-3">
                      <dt className="w-16 shrink-0 text-xs text-ink-faint">{k}</dt>
                      <dd className="flex-1 text-sm">{v}</dd>
                      <button type="button" onClick={() => jump(s)} className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-ink underline decoration-ink/30 underline-offset-4"><PencilLine className="h-3 w-3" aria-hidden />Ubah</button>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                  <input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={f.consent} onChange={(e) => set({ consent: e.target.checked })} aria-invalid={errors.consent ? 'true' : undefined} />
                  <span>Informasi ini sesuai dengan yang saya ketahui. Saya setuju lokasi, cerita, dan foto ditampilkan di peta publik, dan laporan beserta kontak saya dikirim ke email tim TitikAir untuk ditinjau. Kontak tidak ditampilkan di peta.</span>
                </label>
                {errors.consent && <p className="mt-1.5 pl-7 text-xs font-medium text-danger">{errors.consent}</p>}
              </div>
              {submitError && (
                <p role="alert" className="flex items-start gap-2 rounded-sm bg-sev-high/[.08] px-3 py-2.5 text-xs font-medium text-danger">
                  <AlertTriangle className="mt-px h-4 w-4 shrink-0" aria-hidden /> {submitError}
                </p>
              )}
            </div>
          )}

          <div className="sticky bottom-16 z-10 -mx-5 mt-10 flex items-center justify-between gap-3 border-t border-line bg-paper/95 px-5 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pt-5 lg:bottom-0">
            {step > 0 ? <Button variant="ghost" icon={ArrowLeft} onClick={() => { setErrors({}); setStep(step - 1) }}>Kembali</Button> : <span className="text-xs text-ink-faint">Sekitar 3 menit</span>}
            {step < 2 ? (
              <Button type="submit" iconRight={ArrowRight}>Lanjut<span className="hidden sm:inline">&nbsp;ke {STEPS[step + 1].toLowerCase()}</span></Button>
            ) : (
              <Button type="submit" icon={Send} loading={submitting}>{submitting ? 'Mengirim laporan' : 'Kirim laporan'}</Button>
            )}
          </div>
        </form>

        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <div className="rounded-md border border-line bg-ivory p-5">
            <p className="text-xs font-semibold">Penilaian awal</p>
            {preview ? (
              <>
                <div className="mb-4 mt-2"><SeverityBadge severity={preview.level} indicative /></div>
                <AssessmentBreakdown assessment={fullAssessment} dense />
              </>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-ink-faint">Muncul setelah lima pertanyaan kondisi di langkah 2 terjawab ({answered}/5). Admin tetap menetapkan tingkat akhir saat verifikasi.</p>
            )}
            <Link to="/tentang#metodologi" className="mt-4 inline-block text-2xs font-semibold text-emerald-deep hover:underline">Lihat kerangka penilaian</Link>
          </div>
          <div className="mt-4 rounded-md border border-line p-5 text-xs leading-relaxed text-ink-soft">
            <p className="font-semibold text-ink">Setelah dikirim</p>
            <p className="mt-1.5">Anda mendapat nomor laporan untuk melacak status. Laporan masuk sebagai <strong className="font-medium text-ink">Menunggu</strong> dan tidak pernah terverifikasi otomatis.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Success({ id, onAnother, emailState, onRetryEmail }) {
  const { locations } = useData()
  const r = locations.find((x) => x.id === id)
  const [copied, setCopied] = useState(false)
  const headRef = useRef(null)
  useEffect(() => { headRef.current?.scrollIntoView({ block: 'start' }); headRef.current?.focus({ preventScroll: true }) }, [])
  const copy = async () => { try { await navigator.clipboard.writeText(id); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* abaikan */ } }
  if (!r) return null
  return (
    <div className="mx-auto grid max-w-4xl animate-slide-up gap-10 py-2 lg:grid-cols-[1fr_22rem]" role="status">
      <div>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-sev-low text-white"><Check className="h-5 w-5" aria-hidden /></span>
          <h2 ref={headRef} tabIndex={-1} className="scroll-mt-24 text-[2rem] leading-tight focus:outline-none">Laporan terkirim</h2>
        </div>
        <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-ink-soft">Terima kasih. Laporan untuk <strong className="font-medium text-ink">{r.name}</strong> sudah tersimpan dan sekarang menunggu peninjauan admin.</p>

        <div className="mt-7 border-y border-line py-5">
          <p className="text-xs text-ink-faint">Nomor laporan Anda</p>
          <div className="mt-1 flex items-center gap-3">
            <span className="serif-num text-5xl text-aqua">{id}</span>
            <button type="button" onClick={copy} className="inline-flex min-h-9 items-center gap-1.5 rounded border border-line px-3 text-xs font-medium text-ink hover:border-ink/40" aria-live="polite">
              {copied ? <><Check className="h-3.5 w-3.5 text-sev-low" aria-hidden />Tersalin</> : <><Copy className="h-3.5 w-3.5" aria-hidden />Salin</>}
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-faint">Catat nomor ini. Di perangkat ini, nomor juga tersimpan di tab Lacak laporan.</p>
        </div>

        <StatusNote record={r} className="mt-6" />

        <p className={`mt-3 flex items-start gap-2 text-sm ${emailState === 'failed' ? 'text-[#7A5310]' : 'text-ink-soft'}`} aria-live="polite">
          {emailState === 'sending' && <><Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden />Mengirim salinan laporan ke tim TitikAir…</>}
          {emailState === 'sent' && <><Mail className="mt-0.5 h-4 w-4 shrink-0 text-sev-low" aria-hidden />Salinan laporan, termasuk foto, sudah dikirim ke email tim TitikAir untuk ditinjau.</>}
          {emailState === 'failed' && <><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span>Salinan belum terkirim ke email tim (periksa koneksi). Laporan tetap tersimpan di perangkat ini. <button type="button" onClick={onRetryEmail} className="font-medium underline underline-offset-2">Kirim ulang</button></span></>}
        </p>

        <div className="mt-7 flex flex-wrap gap-2">
          <Button to={`/lapor?tab=lacak&id=${id}`} icon={Search}>Lacak laporan ini</Button>
          <Button to={`/peta?lokasi=${id}`} variant="secondary" icon={MapIcon}>Lihat di peta</Button>
          <Button variant="ghost" onClick={onAnother}>Buat laporan lain</Button>
        </div>
      </div>
      <div className="rounded-md border border-line bg-ivory p-5">
        <p className="mb-4 text-sm font-medium">Perjalanan laporan</p>
        <StatusTimeline record={r} />
      </div>
    </div>
  )
}

const normalizeId = (v) => {
  const m = String(v).toUpperCase().replace(/\s/g, '').match(/^(?:TA)?-?(\d{1,4})$/)
  return m ? `TA-${m[1].padStart(3, '0')}` : String(v).trim().toUpperCase()
}

function Tracker({ initialId }) {
  const { locations } = useData()
  const [q, setQ] = useState(initialId || '')
  const [result, setResult] = useState(null)
  const mine = useMemo(() => {
    try { return sanitizeMyReports(localStorage.getItem(MY_REPORTS) || '[]').map((id) => locations.find((r) => r.id === id)).filter(Boolean) } catch { return [] }
  }, [locations])
  const find = (id) => {
    const key = normalizeId(id)
    setQ(key)
    setResult(locations.find((r) => r.id === key) || 'notfound')
  }
  useEffect(() => { if (initialId) find(initialId) }, [initialId]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0">
        <form onSubmit={(e) => { e.preventDefault(); find(q) }} className="flex gap-2">
          <label htmlFor="lacak-id" className="sr-only">Nomor laporan</label>
          <input id="lacak-id" className="field tnum uppercase" placeholder="Nomor laporan, contoh TA-033" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <Button type="submit" icon={Search}>Lacak</Button>
        </form>
        <p className="mt-2 text-xs text-ink-faint">Cukup ketik angkanya, misalnya 33.</p>

        <div className="mt-8" aria-live="polite">
          {result === 'notfound' && (
            <EmptyState icon={SearchX} title={`Laporan ${q} tidak ditemukan`} compact>Periksa kembali nomornya (format TA- diikuti tiga angka). Nomor tertera di halaman konfirmasi setelah laporan dikirim.</EmptyState>
          )}
          {result && result !== 'notfound' && (
            <article className="animate-fade-in" aria-labelledby="lacak-judul">
              <p className="tnum text-xs text-ink-faint">{result.id}</p>
              <h2 id="lacak-judul" className="mt-1 text-[1.75rem] leading-tight">{result.name}</h2>
              <p className="text-sm text-ink-soft">{result.regency}, {result.province}. Dilaporkan {fmtDate(result.reportDate)}.</p>
              <StatusNote record={result} className="mt-5" />
              <div className="mt-6 rounded-md border border-line bg-ivory p-5">
                <p className="mb-4 text-sm font-medium">Riwayat status</p>
                <StatusTimeline record={result} />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {result.verificationStatus !== 'rejected'
                  ? <Button to={`/peta?lokasi=${result.id}`} variant="secondary" icon={MapIcon}>Lihat di peta</Button>
                  : <Button to="/lapor" icon={Send}>Kirim laporan baru</Button>}
              </div>
            </article>
          )}
          {!result && <StatusGuide open />}
        </div>
        {result && <StatusGuide className="mt-10" />}
      </div>

      <aside>
        <p className="text-sm font-medium">Laporan Anda di perangkat ini</p>
        {mine.length ? (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {mine.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => find(r.id)} className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-ink/[.03]">
                  <span className="min-w-0">
                    <span className="tnum block text-xs text-ink-faint">{r.id}</span>
                    <span className="block truncate text-sm text-ink">{r.name}</span>
                  </span>
                  <StatusBadge status={r.verificationStatus} size="sm" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-ink-faint">Belum ada. Laporan yang Anda kirim dari browser ini akan muncul di sini otomatis.</p>
        )}
      </aside>
    </div>
  )
}

export default function ReportPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'lacak' ? 'lacak' : 'lapor'
  const [doneId, setDoneId] = useState(null)
  const [emailState, setEmailState] = useState('idle')
  const lastRecord = useRef(null)
  const sendEmail = async (record) => {
    lastRecord.current = record
    setEmailState('sending')
    setEmailState(await sendReportToTeam(record))
  }
  const onDone = (id, record) => { setDoneId(id); sendEmail(record) }
  const [formKey, setFormKey] = useState(0)
  return (
    <>
    <PageHero eyebrow={tab === 'lacak' ? 'Pantau tindak lanjut' : 'Partisipasi warga'} title={tab === 'lacak' ? 'Lacak laporan' : 'Laporkan masalah air bersih'}>
      {tab === 'lacak'
        ? 'Lihat sampai mana laporan Anda diproses, dari Menunggu hingga Bantuan selesai.'
        : 'Tiga langkah singkat: tandai lokasi, jawab beberapa pertanyaan kondisi air, lalu ceritakan. Tidak perlu akun.'}
    </PageHero>
    <div className="page pb-16 pt-2">
      <div className="mb-8 mt-6 flex gap-6 border-b border-line" role="tablist">
        {[['lapor', 'Buat laporan'], ['lacak', 'Lacak laporan']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams(k === 'lacak' ? { tab: 'lacak' } : {})} className={`-mb-px min-h-11 border-b-2 pb-2 text-sm font-medium ${tab === k ? 'border-ink text-ink' : 'border-transparent text-ink-faint hover:text-ink'}`}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'lacak' ? (
        <Tracker key={params.get('id') || 'x'} initialId={params.get('id') || ''} />
      ) : doneId ? (
        <Success id={doneId} emailState={emailState} onRetryEmail={() => lastRecord.current && sendEmail(lastRecord.current)} onAnother={() => { setDoneId(null); setEmailState('idle'); setFormKey((k) => k + 1) }} />
      ) : (
        <ReportForm key={formKey} onDone={onDone} />
      )}
    </div>
    </>
  )
}
