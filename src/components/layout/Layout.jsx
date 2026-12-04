import { Outlet, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import Navbar, { BottomNav } from './Navbar'
import Footer from './Footer'
import { useData } from '../../store/DataContext'
import { RouteLine, useRevealOnScroll } from '../motion/Motion'
import IntroSequence from '../motion/IntroSequence'
import ScrollDrop from '../motion/ScrollDrop'
import { shouldPlayIntro } from '../../lib/intro'
import { isVisibleOnMap } from '../../lib/selectors'

export default function Layout({ bare = false }) {
  const { pathname, hash } = useLocation()
  const { storageError, locations } = useData()
  // Intro hanya saat kunjungan pertama dibuka dari beranda.
  const [intro, setIntro] = useState(() => pathname === '/' && shouldPlayIntro())
  useRevealOnScroll(pathname)
  // Judul tab per halaman, agar riwayat browser dan pembaca layar menyebut halaman yang benar.
  useEffect(() => {
    const T = { '/': 'Beranda', '/peta': 'Peta krisis', '/lapor': 'Laporkan masalah', '/statistik': 'Laporan dan statistik', '/inisiatif': 'Inisiatif', '/edukasi': 'Edukasi', '/tentang': 'Tentang kami' }
    const key = Object.keys(T).find((k) => k !== '/' && pathname.startsWith(k)) || (pathname === '/' ? '/' : null)
    document.title = key ? `${T[key]} | TitikAir` : 'Halaman tidak ditemukan | TitikAir'
  }, [pathname])
  // Gulir ke anchor (misal /tentang#metodologi) atau ke atas saat pindah halaman.
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return }
    const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    return () => clearTimeout(t)
  }, [pathname, hash])
  return (
    <div className="flex min-h-screen flex-col">
      {intro && <IntroSequence records={locations.filter(isVisibleOnMap)} onDone={() => setIntro(false)} />}
      <RouteLine routeKey={pathname} />
      <Navbar />
      {storageError && (
        <div role="alert" className="flex items-center gap-2 bg-sev-high px-5 py-2 text-xs font-medium text-white">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> {storageError}
        </div>
      )}
      <main id="konten" key={pathname} className={`flex-1 animate-page-in ${bare ? '' : 'pb-16 lg:pb-0'}`}>
        <Outlet />
      </main>
      {!bare && <Footer />}
      {/* Di halaman lapor, bilah tombol lengket menempati pojok kanan bawah */}
      {!bare && pathname !== '/lapor' && <ScrollDrop />}
      <BottomNav />
    </div>
  )
}
