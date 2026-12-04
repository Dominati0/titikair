// Suara air yang disintesis langsung di browser (Web Audio API), tanpa file audio.
// Mati secara bawaan; pilihan pengguna disimpan di localStorage.
const KEY = 'titikair:suara'
let ctx = null
let enabled = (() => { try { return localStorage.getItem(KEY) === '1' } catch { return false } })()
const subs = new Set()

export const isSoundOn = () => enabled
export function setSound(v) {
  enabled = v
  try { localStorage.setItem(KEY, v ? '1' : '0') } catch { /* abaikan */ }
  subs.forEach((fn) => fn(v))
  if (v) playDrop(1)
}
export function onSoundChange(fn) { subs.add(fn); return () => subs.delete(fn) }

function audio() {
  if (!enabled || typeof window === 'undefined') return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

// "Tes": nada sinus yang turun cepat, seperti tetesan jatuh ke air.
export function playDrop(pitch = 1, volume = 0.16) {
  const a = audio(); if (!a) return
  const t = a.currentTime
  const o = a.createOscillator(); const g = a.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(1350 * pitch, t)
  o.frequency.exponentialRampToValueAtTime(420 * pitch, t + 0.12)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
  o.connect(g).connect(a.destination)
  o.start(t); o.stop(t + 0.3)
}

// Riak: dengung rendah yang lembut.
export function playRipple(volume = 0.08) {
  const a = audio(); if (!a) return
  const t = a.currentTime
  const o = a.createOscillator(); const g = a.createGain(); const f = a.createBiquadFilter()
  o.type = 'triangle'
  o.frequency.setValueAtTime(220, t)
  o.frequency.exponentialRampToValueAtTime(140, t + 0.6)
  f.type = 'lowpass'; f.frequency.value = 900
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.04)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8)
  o.connect(f).connect(g).connect(a.destination)
  o.start(t); o.stop(t + 0.85)
}

// Bunyi berhasil: dua tetes naik.
export function playChime() {
  playDrop(1)
  setTimeout(() => playDrop(1.5, 0.12), 110)
}
