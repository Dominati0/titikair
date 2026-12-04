import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Home, Droplet } from 'lucide-react'

// Cerita bergulir "jarak berjalan": garis perjalanan tergambar dari rumah ke mata air dan kembali,
// penghitung jarak, waktu, dan liter air ikut berubah sesuai posisi gulir.
// Angka adalah ilustrasi berdasarkan laporan simulasi TA-002 (mata air ±3 km di lembah).
const ONE_WAY_KM = 3
const OUT_MIN = 45
const BACK_MIN = 60
const LITERS = 20
const clamp = (v) => Math.max(0, Math.min(1, v))

const STEPS = [
  { at: 0, title: 'Pukul 05.00, jeriken masih kosong', body: 'Di Desa Fatu Naen (data simulasi), mata air terdekat berada di lembah, sekitar 3 km dari rumah.' },
  { at: 0.34, title: 'Turun ke lembah', body: 'Jalan setapak menurun sekitar 45 menit. Saat kemarau, antrean di mata air bisa lebih lama dari perjalanannya.' },
  { at: 0.62, title: 'Mendaki pulang membawa 20 liter', body: 'Dua puluh kilogram di pundak, jalan menanjak sekitar satu jam.' },
  { at: 0.9, title: 'Dua kali sehari', body: 'Sekitar 12 km dan 3,5 jam setiap hari. Waktu yang hilang dari sekolah, kebun, dan istirahat.' },
]

const ROUTE = 'M92 150 C 190 148, 250 196, 330 232 S 520 300, 640 318 S 700 330, 712 332'

export default function WalkStory() {
  const section = useRef(null)
  const routeRef = useRef(null)
  const [p, setP] = useState(0)
  const [len, setLen] = useState(800)
  const [pt, setPt] = useState({ x: 92, y: 150 })

  useEffect(() => {
    if (routeRef.current) setLen(routeRef.current.getTotalLength())
    let raf = 0
    const update = () => {
      raf = 0
      if (!section.current) return
      const r = section.current.getBoundingClientRect()
      const total = r.height - window.innerHeight
      setP(clamp(-r.top / Math.max(1, total)))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [])

  // Fase: 0.08–0.55 berangkat, 0.55–0.62 mengisi air, 0.62–0.9 pulang.
  const out = clamp((p - 0.08) / 0.47)
  const fill = clamp((p - 0.55) / 0.07)
  const back = clamp((p - 0.62) / 0.28)
  const along = back > 0 ? 1 - back : out
  useEffect(() => {
    const el = routeRef.current
    if (!el) return
    const q = el.getPointAtLength(along * el.getTotalLength())
    setPt({ x: q.x, y: q.y })
  }, [along])

  const km = (out + back) * ONE_WAY_KM
  const minutes = Math.round(out * OUT_MIN + back * BACK_MIN)
  const liters = Math.round(fill * LITERS)
  const step = [...STEPS].reverse().find((s) => p >= s.at) || STEPS[0]
  const carrying = back > 0 || fill > 0.5
  const walker = carrying ? '#E0A944' : '#B5BFA3'
  const drawn = Math.max(out, back > 0 ? 1 : 0)

  return (
    <section ref={section} aria-labelledby="jarak" className="theme-deep relative h-[280vh] bg-night">
      <div className="sticky top-16 flex h-[calc(100svh-4rem)] items-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
        </div>
        <div className="page relative grid w-full gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <p className="eyebrow">Jarak berjalan</p>
            <h2 id="jarak" className="mt-3 text-3xl leading-tight sm:text-4xl">Berapa jauh untuk 20 liter air?</h2>
            <div className="relative mt-8 min-h-[9.5rem]" aria-live="polite">
              <div key={step.title} className="animate-page-in">
                <p className="text-lg font-medium text-ink">{step.title}</p>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-soft">{step.body}</p>
                {step.at === 0.9 && (
                  <Link to="/peta?lokasi=TA-002" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-aqua hover:underline">Lihat lokasinya di peta <ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
                )}
              </div>
            </div>
            <div className="mt-6 flex gap-1.5" aria-hidden>
              {STEPS.map((s) => <span key={s.at} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${p >= s.at ? 'bg-aqua' : 'bg-ink/10'}`} />)}
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="grid grid-cols-3 gap-3 sm:gap-6">
              {[
                ['Jarak ditempuh', km.toFixed(1).replace('.', ','), 'km'],
                ['Waktu', minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}` : `${minutes}`, minutes >= 60 ? 'jam' : 'menit'],
                ['Air dibawa', `${liters}`, 'liter'],
              ].map(([label, v, unit]) => (
                <div key={label} className="border-l border-line pl-3 sm:pl-5">
                  <p className="text-xs text-ink-faint">{label}</p>
                  <p className="serif-num mt-1 text-3xl text-ink sm:text-[2.75rem]">{v}<span className="ml-1 text-sm font-normal text-ink-faint">{unit}</span></p>
                </div>
              ))}
            </div>

            <svg viewBox="0 0 800 420" className="mt-6 w-full" role="img" aria-label={`Ilustrasi perjalanan dari rumah ke mata air: ${km.toFixed(1)} km, ${minutes} menit, membawa ${liters} liter`}>
              <defs>
                <linearGradient id="ws-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3A5E52" /><stop offset="1" stopColor="#203B32" /></linearGradient>
                <radialGradient id="ws-glow"><stop offset="0" stopColor={walker} stopOpacity=".55" /><stop offset="1" stopColor={walker} stopOpacity="0" /></radialGradient>
              </defs>
              {/* kontur latar */}
              {[0, 1, 2, 3].map((i) => (
                <path key={i} d={`M0 ${120 + i * 34} C 200 ${110 + i * 30}, 360 ${200 + i * 26}, 520 ${250 + i * 22} S 760 ${300 + i * 18}, 800 ${300 + i * 20}`} fill="none" stroke="rgba(222,215,200,.06)" />
              ))}
              {/* tanah */}
              <path d="M0 162 C 120 156, 190 160, 330 244 S 520 312, 640 330 S 760 346, 800 344 V420 H0Z" fill="url(#ws-ground)" />
              <path d="M0 162 C 120 156, 190 160, 330 244 S 520 312, 640 330 S 760 346, 800 344" fill="none" stroke="rgba(222,215,200,.25)" strokeWidth="1.2" />
              {/* rute penuh (samar) dan rute yang sudah dilalui */}
              <path ref={routeRef} d={ROUTE} fill="none" stroke="rgba(245,242,233,.18)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
              <path d={ROUTE} fill="none" stroke="url(#ws-line)" strokeWidth="2.5" strokeLinecap="round" style={{ strokeDasharray: len, strokeDashoffset: len * (1 - drawn), stroke: '#B5BFA3' }} />
              {back > 0 && <path d={ROUTE} fill="none" stroke="#E0A944" strokeWidth="2.5" strokeLinecap="round" style={{ strokeDasharray: len, strokeDashoffset: len * back, transform: 'translateY(-6px)' }} opacity=".85" />}
              {/* penanda jarak */}
              {[1, 2].map((k) => { const q = routeRef.current?.getPointAtLength((k / 3) * len); return q ? <g key={k}><line x1={q.x} x2={q.x} y1={q.y + 8} y2={q.y + 22} stroke="rgba(245,242,233,.3)" /><text x={q.x} y={q.y + 36} textAnchor="middle" fill="#C9C4B4" fontSize="12">{k} km</text></g> : null })}
              {/* rumah */}
              <g transform="translate(70 104)">
                <rect x="0" y="0" width="44" height="44" rx="10" fill="#28463B" stroke="rgba(245,242,233,.18)" />
                <foreignObject x="10" y="10" width="24" height="24"><Home className="h-6 w-6 text-ink-soft" /></foreignObject>
              </g>
              <text x="92" y="88" textAnchor="middle" fill="#D6D1C3" fontSize="13">Rumah</text>
              {/* mata air */}
              <g transform="translate(712 332)">
                <circle r={16 + fill * 10} fill="none" stroke="#78866B" strokeOpacity={0.5 - fill * 0.3} />
                <circle r="16" fill="#28463B" stroke="#78866B" strokeOpacity=".6" />
                <foreignObject x="-9" y="-9" width="18" height="18"><Droplet className="h-[18px] w-[18px] text-cyan" /></foreignObject>
              </g>
              <text x="712" y="378" textAnchor="middle" fill="#D6D1C3" fontSize="13">Mata air</text>
              {/* pejalan */}
              <circle cx={pt.x} cy={pt.y - 6} r="26" fill="url(#ws-glow)" />
              <circle cx={pt.x} cy={pt.y - 6} r="7" fill={walker} stroke="#252824" strokeWidth="2" />
              {carrying && <rect x={pt.x + 6} y={pt.y - 4} width="9" height="11" rx="2" fill="#E0A944" stroke="#252824" strokeWidth="1.5" />}
            </svg>
            <p className="mt-2 text-xs text-ink-faint">Ilustrasi berdasarkan laporan simulasi TA-002. Gulir untuk mengikuti perjalanan.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
