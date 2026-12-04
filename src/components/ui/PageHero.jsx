import Photo, { PhotoCredit } from './Photo'

// Header halaman.
// Tanpa `photo`: kepala editorial di atas kertas ivory, dipisah garis tipis.
// Dengan `photo`: foto lebar dengan bayangan arang di sisi teks agar tetap terbaca.
export default function PageHero({ photo, eyebrow, title, children, aside, position = 'object-center' }) {
  if (!photo) {
    return (
      <header className="border-b border-line bg-paper">
        <div className="page flex flex-wrap items-end justify-between gap-6 pb-10 pt-12 sm:pb-12 sm:pt-16">
          <div className="max-w-3xl">
            {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
            <h1 className="text-[2.5rem] leading-[1.05] sm:text-[3.5rem]">{title}</h1>
            {children && <div className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-soft">{children}</div>}
          </div>
          {aside}
        </div>
      </header>
    )
  }
  return (
    <header className="theme-deep relative isolate overflow-hidden bg-charcoal">
      <Photo photo={photo} priority sizes="100vw" className="absolute inset-0 -z-10" imgClassName={position} overlay={<div className="absolute inset-0 bg-gradient-to-r from-charcoal/90 via-charcoal/65 to-charcoal/10" />} />
      <div className="page flex flex-wrap items-end justify-between gap-6 pb-14 pt-20 sm:pb-16 sm:pt-28">
        <div className="max-w-2xl">
          {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
          <h1 className="text-[2.5rem] leading-[1.05] sm:text-[3.5rem]">{title}</h1>
          {children && <div className="mt-5 text-[1.0625rem] leading-relaxed text-ink-soft">{children}</div>}
        </div>
        {aside}
      </div>
      <PhotoCredit photo={photo} className="absolute bottom-3 right-5" />
    </header>
  )
}
