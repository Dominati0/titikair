import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Button from '../components/ui/Button'

// Halaman 404: tetap memberi jalan ke tiga tugas utama, bukan jalan buntu.
export default function NotFoundPage() {
  const links = [
    ['/peta', 'Jelajahi peta krisis', 'Lihat laporan di seluruh Indonesia.'],
    ['/lapor', 'Laporkan masalah air bersih', 'Tiga langkah, sekitar tiga menit.'],
    ['/lapor?tab=lacak', 'Lacak laporan', 'Cek status dengan nomor laporan.'],
  ]
  return (
    <div className="page grid gap-12 py-20 lg:grid-cols-12 lg:py-28">
      <div className="lg:col-span-6">
        <p className="eyebrow">Galat 404</p>
        <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-[3.25rem]">Halaman ini tidak ditemukan</h1>
        <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-ink-soft">Tautannya mungkin keliru atau halamannya sudah dipindahkan. Data laporan Anda tidak terpengaruh.</p>
        <Button to="/" className="mt-8" iconRight={ArrowRight}>Kembali ke beranda</Button>
      </div>
      <ul className="divide-y divide-line self-end border-y border-line lg:col-span-5 lg:col-start-8">
        {links.map(([to, t, d]) => (
          <li key={to}>
            <Link to={to} className="group flex items-center justify-between gap-4 py-4">
              <span><span className="block font-medium text-ink group-hover:underline">{t}</span><span className="block text-sm text-ink-soft">{d}</span></span>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-faint group-hover:text-ink" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
