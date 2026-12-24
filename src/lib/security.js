// Pembatas keamanan sisi klien. Prototipe ini tidak punya server aplikasi, jadi
// data di localStorage, unggahan foto, dan URL yang dirender harus divalidasi
// sebelum dipakai. Ini bukan pengganti autentikasi server.
import { CAUSES, INDONESIA_BOUNDS, INITIATIVE_STATUS, PROBLEMS, PROVINCES, SEVERITY, STATUS, WATER_SOURCES } from './constants.js'

export const LIMITS = {
  name: 80,
  regency: 80,
  description: 1200,
  reporter: 120,
  note: 500,
  photoName: 80,
  initiativeName: 120,
  initiativeText: 800,
  partner: 80,
  milestone: 120,
  photos: 4,
  photoBytes: 10 * 1024 * 1024,
  storeBytes: 4_500_000,
  myReports: 10,
}

const IMAGE_DATA_URL = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const SAFE_SOURCES = new Set(['sample', 'community', 'admin'])
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

export function clampText(value, max) {
  return String(value ?? '').split('\0').join('').trim().slice(0, max)
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]))
}

export function isSafeImageSrc(src) {
  return typeof src === 'string' && src.length <= 1_800_000 && IMAGE_DATA_URL.test(src)
}

export function photoSrc(photo) {
  const src = typeof photo === 'string' ? photo : photo?.src
  return isSafeImageSrc(src) ? src : ''
}

export function photoName(photo, fallback = 'Foto bukti') {
  if (photo && typeof photo === 'object') return clampText(photo.name, LIMITS.photoName) || fallback
  return fallback
}

export function sanitizePhoto(photo) {
  const src = photoSrc(photo)
  if (!src) return null
  return { name: photoName(photo, 'foto.jpg'), src }
}

export function isAllowedImageFile(file) {
  if (!file || typeof file !== 'object') return false
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) return false
  if (!(file.size > 0) || file.size > LIMITS.photoBytes) return false
  return true
}

export async function sniffImageType(file) {
  const buf = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg'
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png'
  if (buf.length >= 6 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return 'image/gif'
  if (buf.length >= 12 && buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return 'image/webp'
  return null
}

export function inIndonesia(lat, lng) {
  const la = Number(lat)
  const lo = Number(lng)
  return Number.isFinite(la) && Number.isFinite(lo)
    && la >= INDONESIA_BOUNDS.south && la <= INDONESIA_BOUNDS.north
    && lo >= INDONESIA_BOUNDS.west && lo <= INDONESIA_BOUNDS.east
}

function asInt(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isInteger(n) || n < min || n > max) return fallback
  return n
}

function asNumber(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < min || n > max) return fallback
  return n
}

function oneOf(value, allowed, fallback) {
  return Object.prototype.hasOwnProperty.call(allowed, value) ? value : fallback
}

function isoDate(value, fallback) {
  const s = String(value || '').slice(0, 10)
  return ISO_DATE.test(s) ? s : fallback
}

function sanitizeAssessment(raw) {
  const a = raw && typeof raw === 'object' ? raw : {}
  return {
    availability: asInt(a.availability, 0, 3, 0),
    distance: asInt(a.distance, 0, 3, 0),
    quality: asInt(a.quality, 0, 3, 0),
    population: asInt(a.population, 0, 3, 0),
    frequency: asInt(a.frequency, 0, 3, 0),
    infrastructure: asInt(a.infrastructure, 0, 3, 0),
  }
}

function sanitizeHistory(raw, fallbackStatus, fallbackDate) {
  const list = Array.isArray(raw) ? raw : []
  const cleaned = list.slice(0, 40).map((h) => {
    if (!h || typeof h !== 'object') return null
    const status = oneOf(h.status, STATUS, null)
    if (!status) return null
    return {
      status,
      date: isoDate(h.date, fallbackDate),
      note: clampText(h.note, LIMITS.note),
    }
  }).filter(Boolean)
  if (!cleaned.length) return [{ status: fallbackStatus, date: fallbackDate, note: '' }]
  return cleaned
}

export function sanitizeLocation(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = String(raw.id || '')
  if (!/^TA-\d{3,4}$/.test(id)) return null
  const name = clampText(raw.name, LIMITS.name)
  const province = PROVINCES.includes(raw.province) ? raw.province : null
  const regency = clampText(raw.regency, LIMITS.regency)
  if (name.length < 1 || !province || regency.length < 1) return null
  if (!inIndonesia(raw.latitude, raw.longitude)) return null
  const reportDate = isoDate(raw.reportDate, '2026-01-01')
  const verificationStatus = oneOf(raw.verificationStatus, STATUS, 'pending')
  const photos = (Array.isArray(raw.photos) ? raw.photos : []).map(sanitizePhoto).filter(Boolean).slice(0, LIMITS.photos)
  const videoName = raw.video && typeof raw.video === 'object' ? clampText(raw.video.name, LIMITS.photoName) : ''
  return {
    id,
    name,
    province,
    regency,
    latitude: Number(Number(raw.latitude).toFixed(5)),
    longitude: Number(Number(raw.longitude).toFixed(5)),
    severity: oneOf(raw.severity, SEVERITY, 'medium'),
    verificationStatus,
    affectedPopulation: asInt(raw.affectedPopulation, 1, 200000, 1),
    primaryCause: oneOf(raw.primaryCause, CAUSES, 'unknown'),
    waterSource: oneOf(raw.waterSource, WATER_SOURCES, 'well'),
    primaryProblem: oneOf(raw.primaryProblem, PROBLEMS, 'scarcity'),
    assessment: sanitizeAssessment(raw.assessment),
    description: clampText(raw.description, LIMITS.description),
    reportDate,
    photos,
    video: videoName ? { name: videoName } : null,
    reporter: raw.reporter ? clampText(raw.reporter, LIMITS.reporter) : null,
    history: sanitizeHistory(raw.history, verificationStatus, reportDate),
    source: SAFE_SOURCES.has(raw.source) ? raw.source : 'community',
  }
}

export function sanitizeInitiative(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = String(raw.id || '')
  if (!/^IN-\d{3,4}$/.test(id)) return null
  const name = clampText(raw.name, LIMITS.initiativeName)
  const locationId = String(raw.locationId || '')
  if (name.length < 1 || !/^TA-\d{3,4}$/.test(locationId)) return null
  const milestones = (Array.isArray(raw.milestones) ? raw.milestones : []).slice(0, 20).map((m) => {
    if (!m || typeof m !== 'object') return null
    const label = clampText(m.label, LIMITS.milestone)
    if (label.length < 1) return null
    return { label, date: isoDate(m.date, '2026-01-01'), done: !!m.done }
  }).filter(Boolean)
  return {
    id,
    name,
    locationId,
    problem: clampText(raw.problem, LIMITS.initiativeText),
    solution: clampText(raw.solution, LIMITS.initiativeText),
    beneficiaries: asInt(raw.beneficiaries, 1, 1_000_000, 1),
    fundingTarget: asNumber(raw.fundingTarget, 0, 1e12, 0),
    fundingRaised: asNumber(raw.fundingRaised, 0, 1e12, 0),
    status: oneOf(raw.status, INITIATIVE_STATUS, 'planned'),
    partner: clampText(raw.partner, LIMITS.partner) || 'Belum ditentukan',
    milestones,
    updatedAt: isoDate(raw.updatedAt, '2026-01-01'),
  }
}

export function sanitizeStore(raw, fallback) {
  if (!raw || typeof raw !== 'object') return fallback
  const locations = (Array.isArray(raw.locations) ? raw.locations : []).map(sanitizeLocation).filter(Boolean)
  const initiatives = (Array.isArray(raw.initiatives) ? raw.initiatives : []).map(sanitizeInitiative).filter(Boolean)
  if (!locations.length) return fallback
  return { locations, initiatives }
}

export function sanitizeMyReports(raw) {
  let list = raw
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw) } catch { return [] }
  }
  if (!Array.isArray(list)) return []
  return list.map((id) => String(id)).filter((id) => /^TA-\d{3,4}$/.test(id)).slice(0, LIMITS.myReports)
}

export function isSafeHttpUrl(value) {
  try {
    const u = new URL(String(value))
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export function isSafeHref(value) {
  const s = String(value || '')
  if (!s || s.startsWith('//')) return false
  if (s.startsWith('/') || s.startsWith('./') || s.startsWith('#') || s.startsWith('mailto:')) return true
  return isSafeHttpUrl(s)
}

const RATE_PREFIX = 'titikair:rl:'

export function consumeRateLimit(key, { max, windowMs }) {
  const now = Date.now()
  const storageKey = RATE_PREFIX + key
  try {
    const parsed = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    const hits = Array.isArray(parsed) ? parsed.filter((t) => now - t < windowMs) : []
    if (hits.length >= max) return { ok: false, retryMs: windowMs - (now - hits[0]) }
    hits.push(now)
    sessionStorage.setItem(storageKey, JSON.stringify(hits))
    return { ok: true, retryMs: 0 }
  } catch {
    return { ok: true, retryMs: 0 }
  }
}

export const ADMIN_SESSION_KEY = 'titikair:admin-demo'
export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000
export const ADMIN_FAIL_KEY = 'titikair:admin-fail'
export const ADMIN_MAX_FAILS = 5
export const ADMIN_LOCK_MS = 60 * 1000

export function readAdminSession() {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw)
    return parsed?.ok === true && typeof parsed.exp === 'number' && Date.now() < parsed.exp
  } catch {
    return false
  }
}

export function writeAdminSession() {
  sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ ok: true, exp: Date.now() + ADMIN_SESSION_TTL_MS }))
}

export function clearAdminSession() {
  try { sessionStorage.removeItem(ADMIN_SESSION_KEY) } catch { /* abaikan */ }
}

export function readAdminLock() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(ADMIN_FAIL_KEY) || 'null')
    if (!parsed || typeof parsed !== 'object') return { fails: 0, lockedUntil: 0 }
    return {
      fails: Number(parsed.fails) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    }
  } catch {
    return { fails: 0, lockedUntil: 0 }
  }
}

export function recordAdminFailure() {
  const now = Date.now()
  const cur = readAdminLock()
  const fails = (now < cur.lockedUntil ? cur.fails : cur.fails) + 1
  const lockedUntil = fails >= ADMIN_MAX_FAILS ? now + ADMIN_LOCK_MS : 0
  const next = { fails: lockedUntil ? 0 : fails, lockedUntil }
  try { sessionStorage.setItem(ADMIN_FAIL_KEY, JSON.stringify(next)) } catch { /* abaikan */ }
  return next
}

export function clearAdminFailures() {
  try { sessionStorage.removeItem(ADMIN_FAIL_KEY) } catch { /* abaikan */ }
}
