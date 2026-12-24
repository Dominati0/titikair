import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Copy, Check, Crosshair, ImageOff, Lightbulb, HandHeart, ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react'
import { downloadStoryCard } from '../../lib/storyCard'
import { RecordSeverity, SampleTag, SeverityBadge } from '../ui/Badge'
import AssessmentBreakdown from '../shared/AssessmentBreakdown'
import StatusTimeline from '../shared/StatusTimeline'
import { StatusNote } from '../shared/StatusInfo'
import { CAUSES, PROBLEMS, WATER_SOURCES } from '../../lib/constants'
import { fmtCoord, fmtDate, fmtNumber } from '../../lib/format'
import { isVerified } from '../../lib/selectors'
import { recommendIntervention } from '../../lib/recommend'
import { PARAMETERS } from '../../lib/assessment'
import { photoName, photoSrc } from '../../lib/security'

const optionOf = (key, v) => PARAMETERS.find((p) => p.key === key)?.options[Number(v)] ?? '—'

function Fact({ label, children, wide }) {
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <dt className="text-2xs text-ink-faint">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium leading-snug text-ink">{children}</dd>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="border-t border-line px-5 py-4">
      <h3 className="mb-3 text-xs font-medium text-ink-faint">{title}</h3>
      {children}
    </section>
  )
}

export default function DetailPanel({ record, initiative, onClose, onFocus, onPrev, onNext, position }) {
  const [copied, setCopied] = useState(false)
  const [card, setCard] = useState('idle')
  const makeCard = async () => {
    setCard('busy')
    try { await downloadStoryCard(record); setCard('done'); setTimeout(() => setCard('idle'), 2000) } catch { setCard('error') }
  }
  const verified = isVerified(record)
  const copyLink = async () => {
    const url = `${location.origin}${location.pathname}#/peta?lokasi=${record.id}`
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* clipboard tidak tersedia */ }
  }

  return (
    <article aria-labelledby="detail-judul" className="flex h-full flex-col bg-ivory">
      <header className="sticky top-0 z-10 border-b border-line bg-ivory/95 px-5 pb-4 pt-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="tnum text-xs font-semibold text-ink-faint">{record.id}</span>
            {record.source === 'sample' ? <SampleTag /> : <span className="rounded-sm bg-aqua/15 px-1.5 py-px text-2xs font-medium text-aqua">{record.source === 'admin' ? 'Input admin' : 'Laporan warga'}</span>}
          </div>
          <div className="flex items-center">
            {position && (
              <>
                <button onClick={onPrev} className="grid h-8 w-8 place-items-center rounded text-ink-soft hover:bg-ink/5" aria-label="Lokasi sebelumnya dalam daftar"><ChevronLeft className="h-4 w-4" /></button>
                <span className="tnum px-1 text-2xs font-medium text-ink-faint">{position}</span>
                <button onClick={onNext} className="grid h-8 w-8 place-items-center rounded text-ink-soft hover:bg-ink/5" aria-label="Lokasi berikutnya dalam daftar"><ChevronRight className="h-4 w-4" /></button>
              </>
            )}
            <button onClick={onClose} className="ml-1 grid h-8 w-8 place-items-center rounded text-ink-soft hover:bg-ink/5" aria-label="Tutup detail lokasi"><X className="h-4 w-4" /></button>
          </div>
        </div>
        <h2 id="detail-judul" className="text-xl leading-tight">{record.name}</h2>
        <p className="mt-1 text-sm text-ink-soft">Kab. {record.regency}, {record.province}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <RecordSeverity record={record} />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="px-5 pt-4">
          <StatusNote record={record} />
          {!verified && record.verificationStatus !== 'rejected' && (
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              Penilaian awal dari isian pelapor: <SeverityBadge severity={record.severity} indicative size="sm" />
            </p>
          )}
        </div>

        <Section title="Kondisi di lapangan">
          <p className="text-sm leading-relaxed text-ink">{record.description}</p>
        </Section>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-line px-5 py-4">
          <Fact label="Warga terdampak"><span className="tnum">{fmtNumber(record.affectedPopulation)}</span> jiwa</Fact>
          <Fact label="Tanggal laporan">{fmtDate(record.reportDate)}</Fact>
          <Fact label="Sumber air utama">{WATER_SOURCES[record.waterSource] || '—'}</Fact>
          <Fact label="Masalah utama">{PROBLEMS[record.primaryProblem] || '—'}</Fact>
          <Fact label="Penyebab">{CAUSES[record.primaryCause] || '—'}</Fact>
          <Fact label="Kualitas air (dilaporkan)">{optionOf('quality', record.assessment?.quality)}</Fact>
          <Fact label="Jarak ke sumber">{optionOf('distance', record.assessment?.distance)}</Fact>
          <Fact label="Terakhir diperbarui">{fmtDate(record.history?.[record.history.length - 1]?.date || record.reportDate)}</Fact>
          <Fact label="Koordinat" wide>
            <span className="tnum">{fmtCoord(record.latitude, record.longitude)}</span>
          </Fact>
        </dl>

        <div className="flex flex-wrap gap-2 px-5 pb-4">
          <button onClick={onFocus} className="inline-flex items-center gap-1.5 rounded border border-line bg-ink/[.04] px-2.5 py-1.5 text-xs font-medium text-ink hover:border-ink/30"><Crosshair className="h-3.5 w-3.5" aria-hidden /> Perbesar ke lokasi</button>
          <button onClick={copyLink} className="inline-flex items-center gap-1.5 rounded border border-line bg-ink/[.04] px-2.5 py-1.5 text-xs font-medium text-ink hover:border-ink/30" aria-live="polite">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />} {copied ? 'Tautan tersalin' : 'Salin tautan'}
          </button>
          <button onClick={makeCard} disabled={card === 'busy'} className="inline-flex items-center gap-1.5 rounded border border-aqua/40 bg-aqua/10 px-2.5 py-1.5 text-xs font-medium text-aqua hover:bg-aqua/15 disabled:opacity-60" aria-live="polite">
            {card === 'busy' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : card === 'done' ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Download className="h-3.5 w-3.5" aria-hidden />}
            {card === 'busy' ? 'Membuat kartu' : card === 'done' ? 'Kartu diunduh' : card === 'error' ? 'Gagal, coba lagi' : 'Unduh kartu cerita'}
          </button>
        </div>

        <Section title="Foto bukti">
          {record.photos?.length ? (
            <div className="grid grid-cols-2 gap-2">
              {record.photos.map((p, i) => {
                const src = photoSrc(p)
                if (!src) return null
                return (
                <a key={i} href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-sm border border-line">
                  <img src={src} alt={photoName(p, `Foto bukti ${i + 1}`)} className="aspect-[4/3] w-full object-cover" />
                </a>
                )
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-sm border border-dashed border-ink/20 px-3 py-3 text-xs text-ink-faint">
              <ImageOff className="h-4 w-4 shrink-0" aria-hidden />
              {record.source === 'sample' ? 'Data simulasi tidak menyertakan foto. Laporan warga dapat melampirkan hingga 4 foto.' : 'Pelapor tidak melampirkan foto.'}
            </div>
          )}
          {record.video && <p className="mt-2 text-2xs text-ink-faint">Video terlampir: {record.video.name} (hanya metadata yang disimpan di prototipe)</p>}
        </Section>

        <Section title="Riwayat status">
          <StatusTimeline record={record} />
        </Section>

        <Section title="Penilaian kondisi">
          <AssessmentBreakdown assessment={record.assessment} />
          <Link to="/tentang#metodologi" className="mt-3 inline-block text-2xs font-semibold text-emerald-deep hover:underline">Kerangka penilaian proyek, bukan standar resmi</Link>
        </Section>

        <Section title="Rekomendasi intervensi awal">
          <div className="flex gap-2.5">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-sev-medium" aria-hidden />
            <p className="text-sm leading-relaxed text-ink-soft">{recommendIntervention(record)}</p>
          </div>
          <p className="mt-2 text-2xs text-ink-faint">Bersifat indikatif. Keputusan akhir melalui musyawarah warga dan kajian teknis.</p>
          {initiative && (
            <Link to={`/inisiatif#${initiative.id}`} className="mt-3 flex items-center gap-2 rounded-sm bg-aqua/10 px-3 py-2.5 text-xs font-medium text-aqua hover:bg-aqua/15">
              <HandHeart className="h-4 w-4 shrink-0" aria-hidden /> Inisiatif terkait: {initiative.name}
            </Link>
          )}
        </Section>

      </div>
    </article>
  )
}
