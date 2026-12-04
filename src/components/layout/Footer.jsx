import { Link } from 'react-router-dom'
import Logo from '../ui/Logo'
import { NAV_LINKS, MORE_LINKS } from './Navbar'
import SoundToggle from '../motion/SoundToggle'

const year = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="theme-deep bg-night pb-16 lg:pb-0">
      <div className="page grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo />
          <p className="mt-6 max-w-sm font-serif text-[1.375rem] leading-snug text-ink">
            Membuka akses air bersih, dimulai dari satu titik di peta.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-soft">
            TitikAir menghimpun laporan warga tentang kekurangan air bersih, memverifikasinya dengan kerangka penilaian terbuka, lalu mengurutkan wilayah yang perlu dibantu lebih dulu.
          </p>
        </div>

        <nav aria-label="Navigasi footer" className="md:col-span-2">
          <h2 className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-ink-faint">Navigasi</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">
            {[...NAV_LINKS, ...MORE_LINKS].map((l) => <li key={l.to}><Link className="hover:text-ink" to={l.to}>{l.label}</Link></li>)}
          </ul>
        </nav>

        <div className="md:col-span-2">
          <h2 className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-ink-faint">Aksi</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">
            <li><Link className="hover:text-ink" to="/lapor">Laporkan masalah</Link></li>
            <li><Link className="hover:text-ink" to="/lapor?tab=lacak">Lacak laporan</Link></li>
            <li><Link className="hover:text-ink" to="/admin">Dasbor admin</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h2 className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-ink-faint">Kontak</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-soft">
            <li><a className="hover:text-ink" href="mailto:halo@titikair.contoh">halo@titikair.contoh</a></li>
            <li>Media sosial: belum tersedia selama tahap prototipe</li>
          </ul>
          <p className="mt-6 text-xs leading-relaxed text-ink-faint">
            Mendukung TPB/SDGs 1.4.1, 6.1, dan 6.1.1.
          </p>
          <div className="mt-5 flex items-center gap-3 text-xs text-ink-faint"><SoundToggle /> Suara antarmuka (bawaan: mati)</div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="page flex flex-col gap-2 py-5 text-xs text-ink-faint md:flex-row md:justify-between">
          <p>© {year} TitikAir. Prototipe hackathon. Seluruh data lokasi dan inisiatif adalah simulasi, bukan data krisis nyata.</p>
          <p>Peta © Esri, kontributor OpenStreetMap. Batas provinsi: geoBoundaries/OSM (ODbL). Garis pantai: Natural Earth. Foto: Unsplash, <Link className="underline hover:text-ink" to="/tentang#kredit">kredit</Link>.</p>
        </div>
      </div>
    </footer>
  )
}
