import { useCallback, useEffect, useRef, useState } from 'react'
import { GEO, project, DOTS } from '../../data/indonesiaGeo'
import { SEVERITY, PENDING_COLOR } from '../../lib/constants'
import { isVerified } from '../../lib/selectors'
import { setIntroActive } from '../../lib/intro'
import { playDrop, playRipple } from '../../lib/sound'

// Intro sinematik (canvas 2D, tanpa pustaka tambahan):
// 1) setetes air jatuh, 2) riak menyebar dan memunculkan Nusantara titik demi titik,
// 3) titik laporan menyala, 4) logo dan tagline muncul, 5) layar memudar ke beranda.
const T = { impact: 950, reveal: 2550, points: 2500, brand: 3000, exit: 4700, end: 5500 }
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)

export default function IntroSequence({ records, onDone }) {
  const canvas = useRef(null)
  const [phase, setPhase] = useState('play') // play → brand → exit
  const [pct, setPct] = useState(0)
  const finished = useRef(false)

  const finish = useCallback(() => {
    if (finished.current) return
    finished.current = true
    setPhase('exit')
    setTimeout(() => { setIntroActive(false); onDone() }, 650)
  }, [onDone])

  useEffect(() => {
    setIntroActive(true)
    const c = canvas.current
    const ctx = c.getContext('2d')
    let raf
    let w, h, dpr, s, ox, oy, cx, cy, maxDist
    const dots = []
    const pts = records.map((r, i) => {
      const [x, y] = project(r.latitude, r.longitude)
      return { x, y, color: isVerified(r) ? SEVERITY[r.severity].color : PENDING_COLOR, delay: T.points + (i % 30) * 38 + Math.floor(i / 30) * 60 }
    })

    const layout = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth; h = window.innerHeight
      c.width = w * dpr; c.height = h * dpr
      c.style.width = `${w}px`; c.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      s = Math.min((w * 0.9) / GEO.width, (h * 0.62) / GEO.height)
      ox = (w - GEO.width * s) / 2
      oy = h * 0.5 - (GEO.height * s) / 2
      cx = w / 2; cy = h * 0.5
      dots.length = 0
      maxDist = 0
      for (let i = 0; i < DOTS.length; i += 2) {
        const x = ox + DOTS[i] * s, y = oy + DOTS[i + 1] * s
        const d = Math.hypot(x - cx, y - cy)
        maxDist = Math.max(maxDist, d)
        dots.push({ x, y, d, j: Math.random() })
      }
    }
    layout()
    window.addEventListener('resize', layout)

    const t0 = performance.now()
    // Suara hanya terdengar bila pengguna pernah menyalakannya dan browser mengizinkan.
    const sfx = setTimeout(() => { playDrop(0.9, 0.2); playRipple(0.1) }, T.impact)
    const draw = (now) => {
      const t = now - t0
      ctx.clearRect(0, 0, w, h)

      // 1. Tetesan jatuh
      if (t < T.impact) {
        const p = ease(t / T.impact) ** 2
        const y = -40 + (cy + 40) * p
        const stretch = 1 + p * 0.8
        ctx.save()
        ctx.translate(cx, y)
        ctx.scale(1, stretch)
        const g = ctx.createRadialGradient(-2, -3, 1, 0, 0, 9)
        g.addColorStop(0, '#F5F2E9'); g.addColorStop(1, '#B5BFA3')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(0, -12); ctx.bezierCurveTo(6, -4, 8, 2, 8, 5); ctx.arc(0, 5, 8, 0, Math.PI); ctx.bezierCurveTo(-8, 2, -6, -4, 0, -12)
        ctx.fill()
        ctx.restore()
        // jejak cahaya
        ctx.strokeStyle = 'rgba(222,215,200,.25)'
        ctx.lineWidth = 1
        ctx.beginPath(); ctx.moveTo(cx, Math.max(0, y - 120 * p)); ctx.lineTo(cx, y - 12); ctx.stroke()
      }

      // 2. Riak
      const rt = t - T.impact
      if (rt > 0) {
        const radius = ease(rt / (T.reveal - T.impact)) * (maxDist + 40)
        for (let k = 0; k < 3; k++) {
          const rk = Math.max(0, radius - k * 38)
          const a = Math.max(0, 0.55 - rt / 3600 - k * 0.12)
          if (rk > 0 && a > 0) {
            ctx.strokeStyle = `rgba(181,191,163,${a})`
            ctx.lineWidth = k === 0 ? 1.6 : 1
            ctx.beginPath(); ctx.ellipse(cx, cy, rk, rk * 0.92, 0, 0, Math.PI * 2); ctx.stroke()
          }
        }
        // kilatan saat tumbukan
        if (rt < 400) {
          const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 120)
          fg.addColorStop(0, `rgba(222,215,200,${0.5 * (1 - rt / 400)})`); fg.addColorStop(1, 'rgba(222,215,200,0)')
          ctx.fillStyle = fg; ctx.fillRect(cx - 120, cy - 120, 240, 240)
        }
        // 3. Titik daratan muncul saat dilewati riak
        const dotR = Math.max(0.8, 1.05 * s * 1.6)
        for (const d of dots) {
          if (d.d > radius) continue
          const a = Math.min(1, (radius - d.d) / 90)
          const lift = (1 - a) * 6
          ctx.fillStyle = a < 0.9 ? `rgba(245,242,233,${0.35 + 0.5 * (1 - a)})` : 'rgba(245,242,233,.26)'
          ctx.beginPath(); ctx.arc(d.x, d.y + lift, dotR, 0, Math.PI * 2); ctx.fill()
        }
      }

      // 4. Titik laporan menyala
      for (const p of pts) {
        const pt = t - p.delay
        if (pt <= 0) continue
        const x = ox + p.x * s, y = oy + p.y * s
        const k = ease(pt / 500)
        const rr = Math.max(3, 4.2 * s) * (k < 1 ? 0.4 + 0.9 * k : 1)
        const ring = (pt % 2200) / 2200
        ctx.strokeStyle = p.color
        ctx.globalAlpha = (1 - ring) * 0.6
        ctx.lineWidth = 1
        ctx.beginPath(); ctx.arc(x, y, rr + ring * 16, 0, Math.PI * 2); ctx.stroke()
        ctx.globalAlpha = 1
        const glow = ctx.createRadialGradient(x, y, 0, x, y, rr * 4)
        glow.addColorStop(0, p.color + '66'); glow.addColorStop(1, p.color + '00')
        ctx.fillStyle = glow; ctx.fillRect(x - rr * 4, y - rr * 4, rr * 8, rr * 8)
        ctx.fillStyle = p.color
        ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill()
      }

      setPct(Math.min(100, Math.round((t / T.reveal) * 100)))
      if (t > T.brand && phase === 'play') setPhase((ph) => (ph === 'play' ? 'brand' : ph))
      if (t > T.exit) finish()
      if (t < T.end) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    const onKey = (e) => { if (['Escape', 'Enter', ' '].includes(e.key)) finish() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(sfx)
      window.removeEventListener('resize', layout)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      className={`theme-deep fixed inset-0 z-[3000] bg-night transition-[opacity,transform] duration-700 ease-out ${phase === 'exit' ? 'pointer-events-none scale-[1.03] opacity-0' : 'opacity-100'}`}
      role="dialog"
      aria-label="Intro TitikAir"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
      </div>
      <canvas ref={canvas} className="absolute inset-0" aria-hidden />

      <div className={`pointer-events-none absolute inset-x-0 top-[16%] text-center transition-all duration-1000 ease-out sm:top-[14%] ${phase === 'play' ? 'translate-y-4 opacity-0' : 'translate-y-0 opacity-100'}`}>
        <p className="font-serif text-5xl text-ink sm:text-7xl">TitikAir</p>
        <p className="mt-3 text-sm text-ink-soft sm:text-base">Setiap tetes punya cerita.</p>
      </div>

      <button onClick={finish} className="absolute right-5 top-5 rounded-full border border-line px-4 py-2 text-sm text-ink-soft transition-colors hover:border-ink/30 hover:text-ink sm:right-8 sm:top-8">
        Lewati intro
      </button>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 sm:p-8">
        <div className="text-xs text-ink-faint">
          <p className="serif-num text-3xl text-ink sm:text-4xl">{String(pct).padStart(3, '0')}</p>
          <p className="mt-1">Memetakan titik air di Nusantara</p>
        </div>

      </div>
    </div>
  )
}
