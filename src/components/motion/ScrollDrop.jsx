import { useEffect, useRef, useState } from 'react'
import { ArrowUp } from 'lucide-react'

// Indikator gulir berbentuk tetes air: terisi saat halaman digulir. Klik untuk kembali ke atas.
export default function ScrollDrop() {
  const level = useRef(null)
  const pctText = useRef(null)
  const [show, setShow] = useState(false)
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0
      setShow(max > 400 && window.scrollY > 120)
      if (level.current) level.current.style.transform = `translateY(${(6 + (1 - p) * 52).toFixed(2)}px)`
      if (pctText.current) pctText.current.textContent = `${Math.round(p * 100)}%`
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [])
  const drop = 'M32 3C22 16 12 28 12 40a20 20 0 0 0 40 0C52 28 42 16 32 3Z'
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Kembali ke atas"
      className={`group fixed bottom-20 right-4 ${show ? '' : 'ta-paused'} z-[1080] grid place-items-center transition-[opacity,transform] duration-500 lg:bottom-20 lg:right-6 ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
    >
      <svg width="54" height="54" viewBox="0 0 64 64" className="overflow-visible drop-shadow-[0_6px_16px_rgba(37,40,36,.22)]" aria-hidden>
        <defs>
          <clipPath id="ta-scroll-drop"><path d={drop} /></clipPath>
          <linearGradient id="ta-scroll-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B5BFA3" /><stop offset="1" stopColor="#203B32" /></linearGradient>
        </defs>
        <path d={drop} fill="#FFFFFF" stroke="rgba(32,59,50,.45)" strokeWidth="1.5" />
        <g clipPath="url(#ta-scroll-drop)">
          <g ref={level} className="ta-wave" style={{ transform: 'translateY(58px)', transition: 'transform .25s ease-out' }}>
            <path d="M-64 4 Q-56 0 -48 4 T-32 4 T-16 4 T0 4 T16 4 T32 4 T48 4 T64 4 T80 4 T96 4 T112 4 T128 4 V80 H-64Z" fill="url(#ta-scroll-fill)" fillOpacity=".9" />
          </g>
        </g>
      </svg>
      <span ref={pctText} className="tnum pointer-events-none absolute top-[27px] text-[10px] font-semibold text-ink group-hover:opacity-0">0%</span>
      <ArrowUp className="pointer-events-none absolute top-[26px] h-3.5 w-3.5 text-ink opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
    </button>
  )
}
