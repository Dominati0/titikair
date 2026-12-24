import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { X, ImageOff, CheckCircle2, XCircle, PlayCircle, HandHeart, Flag, RotateCcw, Save, Inbox, Phone } from 'lucide-react'
import { useData } from '../../store/DataContext'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { SeverityBadge, StatusBadge, RecordSeverity, SampleTag } from '../../components/ui/Badge'
import StatusTimeline from '../../components/shared/StatusTimeline'
import CoordinatePicker from '../../components/shared/CoordinatePicker'
import AssessmentEditor from './AssessmentEditor'
import { assess, populationBand } from '../../lib/assessment'
import { CAUSES, PROBLEMS, WATER_SOURCES, INDONESIA_BOUNDS } from '../../lib/constants'
import { fmtCoord, fmtDate, fmtNumber } from '../../lib/format'
import { isUnverified, isVerified } from '../../lib/selectors'
import { playChime } from '../../lib/sound'
import { LIMITS, photoSrc } from '../../lib/security'

const VIEWS = [
  { key: 'antrean', label: 'Perlu ditinjau', test: isUnverified },
  { key: 'terverifikasi', label: 'Terverifikasi', test: isVerified },
  { key: 'ditolak', label: 'Ditolak', test: (r) => r.verificationStatus === 'rejected' },
  { key: 'semua', label: 'Semua', test: () => true },
]

function inBounds(la, lo) {
  return la >= INDONESIA_BOUNDS.south && la <= INDONESIA_BOUNDS.north && lo >= INDONESIA_BOUNDS.west && lo <= INDONESIA_BOUNDS.east
}

function ReviewPanel({ record, onClose }) {
  const { setStatus, updateLocation } = useData()
  const [a, setA] = useState(record.assessment)
  const [severity, setSeverity] = useState(record.severity)
  const [coords, setCoords] = useState({ lat: record.latitude, lng: record.longitude })
  const [note, setNote] = useState('')
  const [noteErr, setNoteErr] = useState('')
  const [flash, setFlash] = useState('')
  useEffect(() => {
    setA(record.assessment); setSeverity(isVerified(record) ? record.severity : assess({ ...record.assessment, population: populationBand(record.affectedPopulation) }).level)
    setCoords({ lat: record.latitude, lng: record.longitude }); setNote(''); setNoteErr(''); setFlash('')
  }, [record.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const coordsOk = inBounds(Number(coords.lat), Number(coords.lng))
  const patch = () => ({ assessment: { ...a, population: populationBand(record.affectedPopulation) }, severity, latitude: Number(coords.lat), longitude: Number(coords.lng) })
  const done = (msg) => { setFlash(msg); setNote('') }
  const act = (status, msg, requireNote = false) => {
    if (requireNote && note.trim().length < 5) { setNoteErr('Tuliskan alasan penolakan agar pelapor tahu apa yang perlu diperbaiki.'); return }
    if (!coordsOk) return
    setNoteErr('')
    setStatus(record.id, status, note.trim() || undefined, status === 'rejected' ? {} : patch())
    if (status === 'verified') playChime()
    done(msg)
  }
  const s = record.verificationStatus

  return (
    <div className="flex h-full flex-col bg-ivory">
      <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><span className="tnum text-xs font-semibold text-ink-faint">{record.id}</span>{record.source === 'sample' && <SampleTag />}</div>
          <h2 className="font-sans mt-1 truncate text-lg font-semibold">{record.name}</h2>
          <p className="text-xs text-ink-faint">{record.regency}, {record.province}. Dilaporkan {fmtDate(record.reportDate)}</p>
          <div className="mt-2 flex gap-1.5"><StatusBadge status={s} /><RecordSeverity record={record} /></div>
        </div>
        <button onClick={onClose} className="grid h-8 w-8 shrink-0 place-items-center rounded hover:bg-ink/5" aria-label="Tutup peninjauan"><X className="h-4 w-4" /></button>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {flash && <p role="status" className="flex items-center gap-2 rounded-sm bg-emerald/10 px-3 py-2.5 text-xs font-semibold text-emerald-deep"><CheckCircle2 className="h-4 w-4" aria-hidden /> {flash}</p>}

        <section>
          <h3 className="text-xs font-semibold">Laporan</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{record.description}</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div><dt className="text-ink-faint">Warga terdampak</dt><dd className="tnum font-semibold">{fmtNumber(record.affectedPopulation)} jiwa</dd></div>
            <div><dt className="text-ink-faint">Sumber air</dt><dd className="font-semibold">{WATER_SOURCES[record.waterSource]}</dd></div>
            <div><dt className="text-ink-faint">Masalah</dt><dd className="font-semibold">{PROBLEMS[record.primaryProblem]}</dd></div>
            <div><dt className="text-ink-faint">Penyebab</dt><dd className="font-semibold">{CAUSES[record.primaryCause]}</dd></div>
          </dl>
          {record.reporter && <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-soft"><Phone className="h-3.5 w-3.5" aria-hidden /> Kontak pelapor (privat): <strong>{record.reporter}</strong></p>}
        </section>

        <section>
          <h3 className="text-xs font-semibold">Bukti</h3>
          {record.photos?.length ? (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {record.photos.map((p, i) => {
                const src = photoSrc(p)
                if (!src) return null
                return <a key={i} href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt={`Bukti ${i + 1}`} className="aspect-square w-full rounded-sm border border-line object-cover" /></a>
              })}
            </div>
          ) : (
            <p className="mt-2 flex items-center gap-2 text-xs text-ink-faint"><ImageOff className="h-4 w-4" aria-hidden /> Tidak ada foto. Pertimbangkan konfirmasi lewat kontak pelapor atau perangkat desa.</p>
          )}
          {record.video && <p className="mt-2 text-xs text-ink-faint">Video: {record.video.name}</p>}
        </section>

        <section>
          <div className="flex items-baseline justify-between"><h3 className="text-xs font-semibold">Koordinat</h3><span className="tnum text-2xs text-ink-faint">{coordsOk ? fmtCoord(coords.lat, coords.lng) : 'Di luar wilayah Indonesia'}</span></div>
          <CoordinatePicker lat={coords.lat} lng={coords.lng} onPick={(lat, lng) => setCoords({ lat, lng })} className="mt-2 h-48" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input aria-label="Garis lintang" className="field tnum py-1.5 text-xs" value={coords.lat} onChange={(e) => setCoords((c) => ({ ...c, lat: e.target.value }))} />
            <input aria-label="Garis bujur" className="field tnum py-1.5 text-xs" value={coords.lng} onChange={(e) => setCoords((c) => ({ ...c, lng: e.target.value }))} />
          </div>
          {!coordsOk && <p className="mt-1.5 text-xs font-medium text-danger">Perbaiki koordinat sebelum menyimpan.</p>}
        </section>

        {s !== 'rejected' && (
          <section>
            <h3 className="mb-2 text-xs font-semibold">Penilaian dan tingkat</h3>
            <AssessmentEditor assessment={a} population={record.affectedPopulation} severity={severity} onChange={setA} onSeverity={setSeverity} />
          </section>
        )}

        <section>
          <label htmlFor="catatan" className="text-xs font-semibold">Catatan untuk riwayat</label>
          <textarea id="catatan" rows={2} maxLength={LIMITS.note} className="field mt-1.5 text-sm" placeholder="Misal: dikonfirmasi oleh kepala dusun lewat telepon" value={note} onChange={(e) => { setNote(e.target.value); setNoteErr('') }} aria-invalid={noteErr ? 'true' : undefined} />
          {noteErr && <p className="mt-1 text-xs font-medium text-danger">{noteErr}</p>}
        </section>

        <section>
          <h3 className="mb-3 text-xs font-semibold">Riwayat</h3>
          <StatusTimeline record={record} />
        </section>
      </div>

      <footer className="flex flex-wrap gap-2 border-t border-line px-5 py-3">
        {s === 'pending' && <Button icon={PlayCircle} onClick={() => act('under_review', 'Laporan sedang ditinjau.')}>Mulai tinjau</Button>}
        {(s === 'pending' || s === 'under_review') && <Button icon={CheckCircle2} disabled={!coordsOk} onClick={() => act('verified', `Laporan terverifikasi dengan tingkat ${severity === 'high' ? 'tinggi' : severity === 'medium' ? 'sedang' : 'rendah'}. Penanda di peta sudah diperbarui.`)}>Verifikasi</Button>}
        {(s === 'pending' || s === 'under_review') && <Button variant="danger" icon={XCircle} onClick={() => act('rejected', 'Laporan ditolak dan disembunyikan dari peta.', true)}>Tolak</Button>}
        {s === 'verified' && <Button icon={HandHeart} onClick={() => act('assistance_planning', 'Masuk perencanaan bantuan.')}>Masuk perencanaan bantuan</Button>}
        {s === 'assistance_planning' && <Button icon={Flag} onClick={() => act('completed', 'Ditandai selesai.')}>Tandai selesai</Button>}
        {isVerified(record) && <Button variant="secondary" icon={Save} disabled={!coordsOk} onClick={() => { updateLocation(record.id, patch()); done('Perubahan tersimpan.') }}>Simpan perubahan</Button>}
        {s === 'rejected' && <Button variant="secondary" icon={RotateCcw} onClick={() => act('under_review', 'Laporan dibuka kembali untuk ditinjau.')}>Buka kembali</Button>}
        {s !== 'rejected' && <Link to={`/peta?lokasi=${record.id}`} className="ml-auto self-center text-xs font-semibold text-emerald-deep hover:underline">Lihat di peta</Link>}
      </footer>
    </div>
  )
}

export default function AdminReports() {
  const { locations } = useData()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState('antrean')
  const selectedId = params.get('id')
  const v = VIEWS.find((x) => x.key === view)
  const rows = useMemo(() => locations.filter(v.test).sort((a, b) => b.reportDate.localeCompare(a.reportDate)), [locations, v])
  const selected = locations.find((r) => r.id === selectedId)
  const open = (id) => setParams({ tab: 'laporan', ...(id ? { id } : {}) })

  // Tutup dengan Escape, kunci scroll latar, dan pindahkan fokus ke panel.
  useEffect(() => {
    if (!selected) return
    const onKey = (e) => e.key === 'Escape' && open(null)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => document.querySelector('[role="dialog"] button[aria-label="Tutup peninjauan"]')?.focus(), 50)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; clearTimeout(t) }
  }, [selected?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <h1 className="text-2xl">Laporan masuk</h1>
      <p className="mt-1 text-sm text-ink-soft">Periksa bukti dan koordinat, tetapkan tingkat, lalu verifikasi atau tolak.</p>
      <div className="mt-6 flex gap-5 overflow-x-auto border-b border-line" role="tablist">
        {VIEWS.map((x) => (
          <button key={x.key} role="tab" aria-selected={view === x.key} onClick={() => setView(x.key)} className={`-mb-px shrink-0 border-b-2 pb-2.5 text-sm font-semibold ${view === x.key ? 'border-aqua text-aqua' : 'border-transparent text-ink-faint hover:text-ink'}`}>
            {x.label} <span className="tnum text-xs opacity-70">{locations.filter(x.test).length}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 overflow-x-auto rounded-md border border-line bg-ivory">
        {rows.length ? (
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead><tr className="border-b border-line text-xs text-ink-soft">
              <th className="px-4 py-2.5 font-semibold">ID</th><th className="py-2.5 font-semibold">Lokasi</th><th className="py-2.5 font-semibold">Tanggal</th><th className="py-2.5 font-semibold">Status</th><th className="py-2.5 font-semibold">Tingkat</th><th className="py-2.5 text-right font-semibold">Warga</th><th className="px-4 py-2.5"><span className="sr-only">Aksi</span></th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={`border-b border-line last:border-0 ${r.id === selectedId ? 'bg-aqua/10' : 'hover:bg-ink/[.02]'}`}>
                  <td className="tnum px-4 py-3 text-xs font-semibold text-ink-faint">{r.id}</td>
                  <td className="py-3"><span className="font-semibold">{r.name}</span><span className="block text-xs text-ink-faint">{r.regency}, {r.province}</span></td>
                  <td className="tnum py-3 text-xs">{fmtDate(r.reportDate)}</td>
                  <td className="py-3"><StatusBadge status={r.verificationStatus} size="sm" /></td>
                  <td className="py-3">{isVerified(r) ? <SeverityBadge severity={r.severity} size="sm" /> : <SeverityBadge severity={r.severity} indicative size="sm" />}</td>
                  <td className="tnum py-3 text-right text-xs font-semibold">{fmtNumber(r.affectedPopulation)}</td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant={isUnverified(r) ? 'primary' : 'secondary'} onClick={() => open(r.id)}>{isUnverified(r) ? 'Tinjau' : 'Buka'}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <EmptyState icon={Inbox} title="Tidak ada laporan di tampilan ini" />}
      </div>

      {selected && (
        <div className="fixed inset-0 z-[1100]">
          <div className="absolute inset-0 animate-fade-in bg-navy/40" onClick={() => open(null)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label={`Tinjau ${selected.name}`} className="absolute inset-y-0 right-0 w-full max-w-xl animate-slide-in shadow-panel">
            <ReviewPanel record={selected} onClose={() => open(null)} />
          </div>
        </div>
      )}
    </div>
  )
}
