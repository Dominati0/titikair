import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, MapPin, Check, Info, HandHeart } from 'lucide-react'
import { useData } from '../store/DataContext'
import EmptyState from '../components/ui/EmptyState'
import { SampleTag } from '../components/ui/Badge'
import Photo, { PhotoCredit } from '../components/ui/Photo'
import { PHOTOS } from '../config/media'

const ROW_PHOTOS = [PHOTOS.sumbaHills, PHOTOS.children, PHOTOS.sumbaRoad, PHOTOS.sprout, PHOTOS.rajaAmpat, PHOTOS.subak]
import { INITIATIVE_STATUS } from '../lib/constants'
import { fmtDate, fmtNumber, fmtRupiah, fmtRupiahCompact } from '../lib/format'

const STATUS_STYLE = {
  planned: 'bg-ink/[.06] text-ink-soft',
  in_progress: 'bg-sev-medium/15 text-[#7A5310]',
  completed: 'bg-emerald/12 text-emerald-deep',
}

export function InitiativeStatus({ status }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}>{INITIATIVE_STATUS[status]}</span>
}

function Progress({ value, label, sub }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-xs">
        <span className="font-semibold text-ink">{label}</span>
        <span className="tnum font-semibold">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-ink/[.07]"><div className="h-1.5 rounded-full bg-forest" style={{ width: `${Math.min(100, value)}%` }} /></div>
      {sub && <p className="tnum mt-1.5 text-2xs text-ink-faint">{sub}</p>}
    </div>
  )
}

function InitiativeRow({ it, location, photo }) {
  const [open, setOpen] = useState(false)
  const funding = it.fundingTarget ? (it.fundingRaised / it.fundingTarget) * 100 : 0
  const done = it.milestones.filter((m) => m.done).length
  return (
    <article id={it.id} data-reveal className="spot scroll-mt-24 overflow-hidden rounded-md border border-line bg-ivory transition-shadow hover:shadow-float">
      <div className="grid lg:grid-cols-12">
        <div className="ta-zoom relative lg:col-span-3">
          <Photo photo={photo} sizes="(min-width:1024px) 25vw, 100vw" className="aspect-[16/9] h-full lg:aspect-auto lg:min-h-[260px]" />
          <span className="absolute bottom-2 left-2 rounded-sm bg-night/80 px-1.5 py-0.5 text-2xs font-medium text-ink/90 backdrop-blur">Foto ilustrasi</span>
        </div>
        <div className="grid gap-6 p-6 lg:col-span-9 lg:grid-cols-9">
        <div className="lg:col-span-3">
          <div className="flex items-center gap-2">
            <InitiativeStatus status={it.status} />
            <span className="tnum text-xs text-ink-faint">{it.id}</span>
          </div>
          <h2 className="mt-3 text-xl leading-snug">{it.name}</h2>
          {location ? (
            <Link to={`/peta?lokasi=${location.id}`} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-deep hover:underline">
              <MapPin className="h-3.5 w-3.5" aria-hidden /> {location.name}, {location.regency}
            </Link>
          ) : <p className="mt-2 text-sm text-ink-faint">Lokasi belum ditautkan</p>}
          <p className="mt-1 text-xs text-ink-faint">Mitra: {it.partner}</p>
        </div>
        <div className="space-y-4 lg:col-span-3">
          <div>
            <h3 className="text-xs font-semibold text-ink-soft">Masalah</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{it.problem}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-ink-soft">Solusi yang diusulkan</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink">{it.solution}</p>
          </div>
        </div>
        <div className="space-y-5 lg:col-span-3">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <span className="text-xs text-ink-faint">Penerima manfaat</span>
            <span className="tnum text-sm font-semibold">{fmtNumber(it.beneficiaries)} jiwa</span>
          </div>
          <Progress value={funding} label="Pendanaan (ilustrasi)" sub={`${fmtRupiahCompact(it.fundingRaised)} dari ${fmtRupiahCompact(it.fundingTarget)}`} />
          <Progress value={it.milestones.length ? (done / it.milestones.length) * 100 : 0} label="Tahapan pekerjaan" sub={`${done} dari ${it.milestones.length} tahap selesai`} />
        </div>
        </div>
      </div>
      <div className="border-t border-line px-6 pb-5">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={`dok-${it.id}`} className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-ink">
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden /> Dokumentasi tahapan
      </button>
      {open && (
        <ol id={`dok-${it.id}`} className="mt-4 grid animate-fade-in gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {it.milestones.map((m) => (
            <li key={m.label} className="flex gap-2.5 text-sm">
              <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full ${m.done ? 'bg-emerald text-white' : 'border border-ink/25'}`} aria-hidden>{m.done && <Check className="h-2.5 w-2.5" />}</span>
              <span>
                <span className={m.done ? 'font-medium text-ink' : 'text-ink-soft'}>{m.label}</span>
                <span className="block text-2xs text-ink-faint">{m.done ? 'Selesai' : 'Target'} {fmtDate(m.date)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      </div>
    </article>
  )
}

export default function InitiativesPage() {
  const { initiatives, locations } = useData()
  const [status, setStatus] = useState('')
  const list = useMemo(() => {
    const order = { in_progress: 0, planned: 1, completed: 2 }
    return initiatives.filter((i) => !status || i.status === status).sort((a, b) => order[a.status] - order[b.status])
  }, [initiatives, status])
  const totals = initiatives.reduce((t, i) => ({ target: t.target + i.fundingTarget, raised: t.raised + i.fundingRaised, people: t.people + i.beneficiaries }), { target: 0, raised: 0, people: 0 })

  return (
    <div className="bg-paper pb-16">
    <header className="theme-deep relative isolate overflow-hidden bg-charcoal text-ink">
      <Photo photo={PHOTOS.children} priority sizes="100vw" className="absolute inset-0 -z-10" imgClassName="object-[50%_35%]" overlay={<div className="absolute inset-0 bg-gradient-to-r from-charcoal/95 via-charcoal/75 to-charcoal/20" />} />
      <div className="page grid gap-10 py-16 sm:py-24 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-3xl leading-tight text-ink sm:text-5xl">Inisiatif air bersih</h1>
          <p className="mt-4 max-w-xl text-[1rem] leading-relaxed text-ink/80">
            Program yang lahir dari lokasi terverifikasi. Setiap inisiatif tertaut ke titik di peta, sehingga siapa pun dapat melihat masalah yang ingin diselesaikan.
          </p>
        </div>
        <dl className="ta-glass grid grid-cols-3 gap-4 self-end rounded-md p-5 lg:col-span-5">
          <div><dt className="text-2xs text-ink/70">Penerima manfaat</dt><dd className="tnum mt-1 text-xl font-semibold text-ink sm:text-2xl">{fmtNumber(totals.people)}</dd></div>
          <div><dt className="text-2xs text-ink/70">Target dana</dt><dd className="tnum mt-1 text-xl font-semibold text-ink sm:text-2xl">{fmtRupiahCompact(totals.target)}</dd></div>
          <div><dt className="text-2xs text-ink/70">Terkumpul</dt><dd className="tnum mt-1 text-xl font-semibold text-ink sm:text-2xl" title={fmtRupiah(totals.raised)}>{fmtRupiahCompact(totals.raised)}</dd></div>
        </dl>
      </div>
      <PhotoCredit photo={PHOTOS.children} className="absolute bottom-3 right-5" />
    </header>
    <div className="page">
      <p className="mt-8 flex items-start gap-2 rounded-sm border border-dashed border-ink/25 px-4 py-3 text-xs leading-relaxed text-ink-soft">
        <Info className="mt-px h-4 w-4 shrink-0" aria-hidden />
        <span>Seluruh inisiatif, mitra, dan angka pendanaan adalah ilustrasi untuk prototipe. TitikAir tidak memproses pembayaran atau donasi. <SampleTag className="ml-1" /></span>
      </p>

      <div className="mt-8 flex flex-wrap gap-1.5 border-b border-line pb-4" role="group" aria-label="Saring menurut status">
        {[['', 'Semua'], ...Object.entries(INITIATIVE_STATUS)].map(([k, l]) => (
          <button key={k} className="chip" aria-pressed={status === k} onClick={() => setStatus(k)}>
            {l} <span className="tnum opacity-70">{k ? initiatives.filter((i) => i.status === k).length : initiatives.length}</span>
          </button>
        ))}
      </div>

      <div className="mt-6">
        {list.length ? <div className="space-y-5">{list.map((it) => <InitiativeRow key={it.id} it={it} photo={ROW_PHOTOS[(Number(it.id.split('-')[1]) - 1) % ROW_PHOTOS.length]} location={locations.find((l) => l.id === it.locationId)} />)}</div> : (
          <EmptyState icon={HandHeart} title="Belum ada inisiatif dengan status ini" />
        )}
      </div>
    </div>
    </div>
  )
}
