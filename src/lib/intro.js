// Status intro bersama: komponen lain (misal animasi peta beranda) menunggu intro selesai.
const KEY = 'titikair:intro-seen'
let active = false
const listeners = new Set()

export function shouldPlayIntro() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try { return sessionStorage.getItem(KEY) !== '1' } catch { return true }
}
export function setIntroActive(v) {
  active = v
  if (!v) {
    try { sessionStorage.setItem(KEY, '1') } catch { /* abaikan */ }
    listeners.forEach((fn) => fn())
  }
}
export const isIntroActive = () => active
export function onIntroDone(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
