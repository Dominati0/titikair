import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, BookX, Clock3 } from 'lucide-react'
import { ARTICLES } from '../data/articles'
import { PHOTOS } from '../config/media'
import PageHero from '../components/ui/PageHero'
import Photo, { PhotoCredit } from '../components/ui/Photo'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'

const photoOf = (a) => PHOTOS[a.photo]

function Meta({ a, inverse }) {
  return (
    <p className={`flex items-center gap-2 text-xs font-semibold ${inverse ? 'text-mint' : 'text-emerald-deep'}`}>
      <span className={`rounded-full px-2 py-0.5 ${inverse ? 'bg-ink/15' : 'bg-emerald/10'}`}>{a.topic}</span>
      <span className={`inline-flex items-center gap-1 font-medium ${inverse ? 'text-ink/70' : 'text-ink-faint'}`}><Clock3 className="h-3 w-3" aria-hidden />{a.minutes} menit baca</span>
    </p>
  )
}

export default function EducationPage() {
  const [lead, ...rest] = ARTICLES
  return (
    <div className="bg-paper">
      <PageHero eyebrow="Edukasi" title="Memahami krisis air bersih">
        Bacaan singkat tentang air bersih, sanitasi, dan mengapa akses yang setara menjadi persoalan keadilan.
      </PageHero>
      <div className="page pb-16">

        <Link to={`/edukasi/${lead.slug}`} className="theme-deep ta-zoom group relative mt-10 block overflow-hidden rounded-md">
          <Photo photo={photoOf(lead)} sizes="100vw" className="aspect-[4/5] sm:aspect-[21/9]" overlay={<div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/50 to-transparent sm:bg-gradient-to-r sm:from-charcoal/95 sm:via-charcoal/60 sm:to-transparent" />} />
          <div className="absolute inset-0 flex flex-col justify-end p-6 sm:max-w-xl sm:justify-center sm:p-12">
            <Meta a={lead} inverse />
            <h2 className="mt-4 text-2xl leading-tight text-ink sm:text-4xl">{lead.title}</h2>
            <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/80">{lead.dek}</p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-mint">Baca artikel <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden /></span>
          </div>
        </Link>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => (
            <Link key={a.slug} data-reveal to={`/edukasi/${a.slug}`} className="spot ta-zoom group flex flex-col overflow-hidden rounded-md border border-line bg-ivory transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-float">
              <Photo photo={photoOf(a)} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="aspect-[16/10]" />
              <div className="flex flex-1 flex-col p-5">
                <Meta a={a} />
                <h2 className="font-sans mt-3 text-lg font-semibold leading-snug group-hover:text-emerald-deep">{a.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{a.dek}</p>
                <span className="mt-4 text-xs font-semibold text-aqua">Baca artikel</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ArticlePage() {
  const { slug } = useParams()
  const idx = ARTICLES.findIndex((a) => a.slug === slug)
  const a = ARTICLES[idx]
  if (!a) {
    return (
      <div className="page py-24">
        <EmptyState icon={BookX} title="Artikel tidak ditemukan" action={<Button to="/edukasi" variant="secondary">Kembali ke Edukasi</Button>}>Artikel ini mungkin sudah dipindahkan.</EmptyState>
      </div>
    )
  }
  const next = ARTICLES[(idx + 1) % ARTICLES.length]
  const p = photoOf(a)
  return (
    <article className="pb-20">
      <header className="theme-deep relative isolate overflow-hidden bg-charcoal text-ink">
        <Photo photo={p} priority sizes="100vw" className="absolute inset-0 -z-10" imgClassName="ta-kenburns" overlay={<div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/70 to-charcoal/30" />} />
        <div className="page max-w-3xl pb-14 pt-10 sm:pb-20">
          <Link to="/edukasi" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/80 hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Semua artikel</Link>
          <div className="mt-24 sm:mt-32"><Meta a={a} inverse /></div>
          <h1 className="mt-4 text-3xl leading-[1.1] text-ink sm:text-5xl">{a.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink/80">{a.dek}</p>
          <p className="mt-6 text-2xs text-ink/60">{p.caption ? `${p.caption}. ` : ''}<PhotoCredit photo={p} /></p>
        </div>
      </header>
      <div className="page prose-ta mt-12 max-w-[42rem]">
        {a.body.map((t, i) => <p key={i} className={i === 0 ? 'text-[1.1875rem] !text-ink first-letter:float-left first-letter:mr-2 first-letter:text-6xl first-letter:font-semibold first-letter:leading-[0.9] first-letter:text-aqua' : ''}>{t}</p>)}
      </div>
      <div className="page mt-14 max-w-[42rem]">
        <Link to={`/edukasi/${next.slug}`} className="ta-zoom group grid grid-cols-[7rem_1fr] items-center gap-4 overflow-hidden rounded-md border border-line bg-ivory pr-4 transition-shadow hover:shadow-float sm:grid-cols-[10rem_1fr]">
          <Photo photo={photoOf(next)} sizes="160px" className="h-full min-h-[6rem]" />
          <span className="py-4">
            <span className="block text-xs text-ink-faint">Artikel berikutnya</span>
            <span className="mt-1 block font-semibold leading-snug group-hover:text-emerald-deep">{next.title}</span>
          </span>
        </Link>
      </div>
    </article>
  )
}
