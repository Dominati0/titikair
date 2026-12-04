import { useEffect, useRef } from 'react'

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches

// Cahaya lembut yang mengikuti kursor (hanya mouse, bukan layar sentuh).
export function CursorGlow() {
  const ref = useRef(null)
  useEffect(() => {
    if (reduced() || !finePointer()) return
    const el = ref.current
    let x = window.innerWidth / 2, y = window.innerHeight / 3, tx = x, ty = y, raf = 0
    const loop = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14
      el.style.transform = `translate3d(${(x - 300).toFixed(1)}px, ${(y - 300).toFixed(1)}px, 0)`
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0
    }
    const move = (e) => { tx = e.clientX; ty = e.clientY; el.style.opacity = '1'; if (!raf) raf = requestAnimationFrame(loop) }
    const leave = () => { el.style.opacity = '0' }
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave) }
  }, [])
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[5] h-[600px] w-[600px] rounded-full opacity-0 transition-opacity duration-700 will-change-transform"
      style={{ background: 'radial-gradient(circle, rgba(32,59,50,0.06) 0%, rgba(222,215,200,0.06) 35%, transparent 70%)' }}
    />
  )
}

// Garis aksen tipis yang menyapu bagian atas layar setiap pindah halaman.
export function RouteLine({ routeKey }) {
  return <div key={routeKey} aria-hidden className="ta-route-line pointer-events-none fixed left-0 right-0 top-0 z-[1001] h-[2px] origin-left bg-gradient-to-r from-aqua via-cyan to-transparent" />
}

// Elemen muncul halus (naik + memudar) saat masuk layar. Gunakan atribut data-reveal
// pada elemen mana pun; data-reveal-delay (ms) untuk efek berurutan.
export function useRevealOnScroll(dep) {
  useEffect(() => {
    if (reduced() || typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        const el = e.target
        el.style.transitionDelay = `${el.dataset.revealDelay || 0}ms`
        el.classList.add('is-in')
        io.unobserve(el)
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    const scan = () => document.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => io.observe(el))
    scan()
    // Pindai ulang paling sering tiap 250 ms (konten lazy), bukan pada setiap perubahan DOM.
    let t = 0
    const mo = new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; scan() }, 250) })
    mo.observe(document.getElementById('konten') || document.body, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect(); clearTimeout(t) }
  }, [dep])
}

// Kemiringan 3D halus mengikuti mouse (untuk peta hero).
export function Tilt({ children, max = 5, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (reduced() || !finePointer()) return
    const el = ref.current
    let raf = 0, rx = 0, ry = 0, trx = 0, try_ = 0
    const loop = () => {
      rx += (trx - rx) * 0.1; ry += (try_ - ry) * 0.1
      el.style.transform = `perspective(1400px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`
      raf = Math.abs(trx - rx) + Math.abs(try_ - ry) > 0.01 ? requestAnimationFrame(loop) : 0
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }
    const move = (e) => {
      const r = el.getBoundingClientRect()
      try_ = ((e.clientX - r.left) / r.width - 0.5) * max
      trx = -((e.clientY - r.top) / r.height - 0.5) * max * 0.7
      kick()
    }
    const leave = () => { trx = 0; try_ = 0; kick() }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [max])
  return <div ref={ref} className={`will-change-transform [transform-style:preserve-3d] ${className}`}>{children}</div>
}

// Menyimpan posisi kursor relatif terhadap kartu yang sedang disorot (untuk efek tepi menyala).
export function useSpotlight() {
  useEffect(() => {
    if (!finePointer()) return
    let raf = 0, last = null
    const move = (e) => {
      last = e
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const el = last.target.closest?.('.card, .spot')
        if (!el) return
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${last.clientX - r.left}px`)
        el.style.setProperty('--my', `${last.clientY - r.top}px`)
      })
    }
    document.addEventListener('pointermove', move, { passive: true })
    return () => { document.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])
}
