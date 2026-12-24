import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LayoutDashboard, Inbox, MapPinned, HandHeart, LogOut, RotateCcw, ExternalLink, KeyRound, ShieldAlert } from 'lucide-react'
import { useData } from '../../store/DataContext'
import Logo from '../../components/ui/Logo'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import { isUnverified } from '../../lib/selectors'
import AdminOverview from './AdminOverview'
import AdminReports from './AdminReports'
import AdminLocations from './AdminLocations'
import AdminInitiatives from './AdminInitiatives'
import { clearAdminFailures, clearAdminSession, readAdminLock, readAdminSession, recordAdminFailure, writeAdminSession } from '../../lib/security'

// Autentikasi DEMO: kata sandi tertulis di kode dan sesi disimpan di sessionStorage.
// Tidak aman untuk produksi. Gantilah dengan Supabase Auth + Row Level Security.
const DEMO_PASSWORD = 'titikair-demo'

function Login({ onLogin }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const lock = readAdminLock()
    if (Date.now() < lock.lockedUntil) {
      setErr('Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.')
      return
    }
    if (pw === DEMO_PASSWORD) { clearAdminFailures(); writeAdminSession(); onLogin() }
    else {
      const next = recordAdminFailure()
      setErr(next.lockedUntil ? 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.' : 'Kata sandi demo salah. Gunakan kata sandi yang tertera di bawah.')
    }
  }
  return (
    <div className="grid min-h-screen place-items-center bg-night gridlines px-5">
      <div className="w-full max-w-sm">
        <Link to="/"><Logo inverse /></Link>
        <form onSubmit={submit} className="mt-8 rounded-md bg-ivory p-6 shadow-panel">
          <h1 className="text-xl">Masuk ke dasbor admin</h1>
          <p className="mt-1 text-sm text-ink-soft">Tinjau laporan, kelola lokasi, dan perbarui inisiatif.</p>
          <label htmlFor="pw" className="mt-6 block text-[0.8125rem] font-semibold">Kata sandi</label>
          <input id="pw" type="password" autoComplete="current-password" maxLength={64} className="field mt-1.5" value={pw} onChange={(e) => { setPw(e.target.value); setErr('') }} aria-invalid={err ? 'true' : undefined} aria-describedby="pw-err" autoFocus />
          {err && <p id="pw-err" className="mt-1.5 text-xs font-medium text-danger">{err}</p>}
          <Button type="submit" className="mt-5 w-full" icon={KeyRound}>Masuk</Button>
          <div className="mt-5 flex gap-2.5 rounded-sm bg-sev-medium/10 px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
            <ShieldAlert className="mt-px h-4 w-4 shrink-0 text-sev-medium" aria-hidden />
            <span>Autentikasi demo, bukan autentikasi produksi. Kata sandi: <code className="rounded-sm bg-night px-1 font-semibold text-ink">{DEMO_PASSWORD}</code></span>
          </div>
        </form>
      </div>
    </div>
  )
}

const TABS = [
  { key: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { key: 'laporan', label: 'Laporan masuk', icon: Inbox },
  { key: 'lokasi', label: 'Lokasi', icon: MapPinned },
  { key: 'inisiatif', label: 'Inisiatif', icon: HandHeart },
]

export default function AdminPage() {
  const [authed, setAuthed] = useState(() => readAdminSession())
  const [params, setParams] = useSearchParams()
  const [confirmReset, setConfirmReset] = useState(false)
  useEffect(() => { document.title = 'Dasbor admin | TitikAir' }, [])
  useEffect(() => {
    if (!authed) return
    const tick = () => { if (!readAdminSession()) setAuthed(false) }
    const id = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [authed])
  const { locations, resetDemo } = useData()
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'ringkasan'
  const go = (key, extra = {}) => setParams({ tab: key, ...extra })
  const queue = locations.filter(isUnverified).length

  if (!authed) return <Login onLogin={() => setAuthed(true)} />

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="theme-deep border-b border-line bg-night text-ink lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4 lg:flex-col lg:items-start lg:gap-3 lg:py-6">
          <Link to="/"><Logo inverse /></Link>
          <span className="rounded-sm bg-sev-medium px-1.5 py-0.5 text-2xs font-semibold text-navy">Mode demo</span>
        </div>
        <nav aria-label="Menu admin" className="overflow-x-auto px-3 pb-3 lg:pb-0">
          <ul className="flex gap-1 lg:flex-col">
            {TABS.map((t) => (
              <li key={t.key}>
                <button onClick={() => go(t.key)} aria-current={tab === t.key ? 'page' : undefined} className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded px-3 py-2 text-sm font-medium transition-colors ${tab === t.key ? 'bg-ink/10 text-ink' : 'text-ink/65 hover:bg-ink/5 hover:text-ink'}`}>
                  <t.icon className="h-4 w-4" aria-hidden />
                  <span className="flex-1 text-left">{t.label}</span>
                  {t.key === 'laporan' && queue > 0 && <span className="tnum rounded-full bg-aqua px-1.5 text-2xs font-semibold text-onaccent">{queue}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden space-y-1 px-3 lg:absolute lg:bottom-5 lg:block lg:w-60">
          <Link to="/peta" className="flex items-center gap-2.5 rounded px-3 py-2 text-sm text-ink/65 hover:bg-ink/5 hover:text-ink"><ExternalLink className="h-4 w-4" aria-hidden /> Lihat peta publik</Link>
          <button onClick={() => setConfirmReset(true)} className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-sm text-ink/65 hover:bg-ink/5 hover:text-ink"><RotateCcw className="h-4 w-4" aria-hidden /> Atur ulang data demo</button>
          <button onClick={() => { clearAdminSession(); setAuthed(false) }} className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-sm text-ink/65 hover:bg-ink/5 hover:text-ink"><LogOut className="h-4 w-4" aria-hidden /> Keluar</button>
        </div>
      </aside>

      <main id="konten" className="min-w-0 px-5 py-8 sm:px-8 lg:py-10">
        {tab === 'ringkasan' && <AdminOverview go={go} />}
        {tab === 'laporan' && <AdminReports />}
        {tab === 'lokasi' && <AdminLocations />}
        {tab === 'inisiatif' && <AdminInitiatives />}
        <div className="mt-12 flex flex-wrap gap-4 border-t border-line pt-5 text-xs lg:hidden">
          <Link to="/peta" className="font-semibold text-ink-soft">Lihat peta publik</Link>
          <button onClick={() => setConfirmReset(true)} className="font-semibold text-ink-soft">Atur ulang data demo</button>
          <button onClick={() => { clearAdminSession(); setAuthed(false) }} className="font-semibold text-ink-soft">Keluar</button>
        </div>
      </main>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Atur ulang data demo?"
        footer={<><Button variant="ghost" onClick={() => setConfirmReset(false)}>Batal</Button><Button variant="danger" icon={RotateCcw} onClick={() => { resetDemo(); setConfirmReset(false); go('ringkasan') }}>Atur ulang data</Button></>}
      >
        <p className="text-sm leading-relaxed text-ink-soft">Semua laporan baru, perubahan status, lokasi, dan inisiatif yang dibuat di browser ini akan dihapus dan diganti dengan data simulasi awal. Tindakan ini tidak dapat dibatalkan.</p>
      </Modal>
    </div>
  )
}
