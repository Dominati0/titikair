import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Megaphone, Home, Map as MapIcon, FileText, Menu, X, HandHeart, BookOpen, Info, ShieldCheck, Search, ArrowRight, UserRound } from 'lucide-react'
import Logo from '../ui/Logo'
import Button from '../ui/Button'

export const NAV_LINKS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/peta', label: 'Peta Krisis' },
  { to: '/statistik', label: 'Laporan' },
  { to: '/tentang', label: 'Tentang Kami' },
]

// Bagian lain yang tidak masuk menu utama tetapi tetap mudah dijangkau.
export const MORE_LINKS = [
  { to: '/inisiatif', label: 'Inisiatif' },
  { to: '/edukasi', label: 'Edukasi' },
]

function useScrolled(threshold = 8) {
  const [v, setV] = useState(false)
  useEffect(() => {
    let raf = 0
    const on = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; setV(window.scrollY > threshold) }) }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [threshold])
  return v
}

// Navigasi lengket yang tenang: menyatu dengan halaman di atas, mendapat garis bawah tipis setelah digulir.
export default function Navbar() {
  const scrolled = useScrolled()
  return (
    <header className={`sticky top-0 z-[1000] border-b bg-paper/95 transition-[border-color,box-shadow] duration-300 ${scrolled ? 'border-line shadow-[0_1px_0_rgba(37,40,36,.04)]' : 'border-transparent'}`}>
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-forest focus:px-3 focus:py-2 focus:text-sm focus:text-onaccent">
        Lewati ke konten
      </a>
      <div className="page flex h-16 items-center justify-between gap-6">
        <NavLink to="/" aria-label="TitikAir, beranda" className="shrink-0"><Logo /></NavLink>
        <nav aria-label="Navigasi utama" className="hidden h-full lg:block">
          <ul className="flex h-full items-center gap-9">
            {NAV_LINKS.map((l) => (
              <li key={l.to} className="h-full">
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) => `relative flex h-full items-center text-[0.9375rem] transition-colors after:absolute after:inset-x-0 after:bottom-3 after:h-[1.5px] after:origin-left after:bg-ink after:transition-transform after:duration-300 ${isActive ? 'font-medium text-ink after:scale-x-100' : 'text-ink-soft after:scale-x-0 hover:text-ink'}`}
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1">
          <NavLink to="/lapor?tab=lacak" className="hidden items-center gap-1.5 rounded px-3 py-2 text-sm text-ink-soft hover:text-ink md:inline-flex"><Search className="h-4 w-4" aria-hidden />Lacak</NavLink>
          <Button to="/lapor" size="md" iconRight={ArrowRight} className="ml-2 hidden sm:inline-flex">Laporkan Masalah</Button>
          <NavLink to="/admin" aria-label="Masuk dasbor admin" title="Dasbor admin" className="ml-1 hidden h-9 w-9 place-items-center rounded-full border border-ink/25 text-ink-soft hover:border-ink/50 hover:text-ink lg:grid"><UserRound className="h-4 w-4" aria-hidden /></NavLink>
        </div>
      </div>
    </header>
  )
}

// Navigasi bawah untuk layar kecil: lima tujuan utama dalam jangkauan ibu jari.
const MORE = [
  { to: '/inisiatif', label: 'Inisiatif', icon: HandHeart },
  { to: '/edukasi', label: 'Edukasi', icon: BookOpen },
  { to: '/tentang', label: 'Tentang Kami', icon: Info },
  { to: '/lapor?tab=lacak', label: 'Lacak laporan', icon: Search },
  { to: '/admin', label: 'Dasbor admin', icon: ShieldCheck },
]

export function BottomNav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  const item = (to, label, Icon, end) => (
    <NavLink to={to} end={end} className={({ isActive }) => `flex flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium ${isActive ? 'text-aqua' : 'text-ink-faint'}`}>
      <Icon className="h-5 w-5" aria-hidden />
      {label}
    </NavLink>
  )
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-[1090] lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-navy/40" onClick={() => setOpen(false)} aria-hidden />
          <nav aria-label="Menu lainnya" className="absolute inset-x-0 bottom-0 animate-slide-up rounded-t-lg border-t border-line bg-ivory px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-3">
            <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-ink/20" aria-hidden />
            <ul className="grid grid-cols-2 gap-2">
              {MORE.map(({ to, label, icon: Icon }) => (
                <li key={to}><NavLink to={to} className="flex items-center gap-3 rounded border border-line px-4 py-3.5 text-sm font-medium text-ink"><Icon className="h-4 w-4 text-aqua" aria-hidden />{label}</NavLink></li>
              ))}
            </ul>
          </nav>
        </div>
      )}
      <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-[1095] border-t border-line bg-paper/[.98] pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="flex h-16 items-stretch">
          {item('/', 'Beranda', Home, true)}
          {item('/peta', 'Peta Krisis', MapIcon)}
          <NavLink to="/lapor" className="flex flex-1 items-center justify-center" aria-label="Laporkan masalah">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-forest text-onaccent"><Megaphone className="h-5 w-5" aria-hidden /></span>
          </NavLink>
          {item('/statistik', 'Laporan', FileText)}
          <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={`flex flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium ${open ? 'text-aqua' : 'text-ink-faint'}`}>
            {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            Lainnya
          </button>
        </div>
      </nav>
    </>
  )
}
