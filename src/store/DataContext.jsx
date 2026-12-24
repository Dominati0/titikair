import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { repository } from './repository'
import { assess } from '../lib/assessment'
import { STATUS } from '../lib/constants'
import { todayISO } from '../lib/format'
import { LIMITS, clampText, consumeRateLimit, inIndonesia, sanitizeInitiative, sanitizeLocation, sanitizePhoto } from '../lib/security'

const DataContext = createContext(null)

function nextId(list, prefix) {
  const max = list.reduce((m, r) => Math.max(m, Number(String(r.id).split('-')[1]) || 0), 0)
  return `${prefix}-${String(max + 1).padStart(3, '0')}`
}

function reducer(state, action) {
  switch (action.type) {
    case 'reset':
      return action.payload
    case 'addLocation':
      return { ...state, locations: [...state.locations, action.payload] }
    case 'updateLocation':
      return {
        ...state,
        locations: state.locations.map((r) => (r.id === action.id ? { ...r, ...action.patch } : r)),
      }
    case 'upsertInitiative': {
      const exists = state.initiatives.some((i) => i.id === action.payload.id)
      return {
        ...state,
        initiatives: exists
          ? state.initiatives.map((i) => (i.id === action.payload.id ? action.payload : i))
          : [...state.initiatives, action.payload],
      }
    }
    default:
      return state
  }
}

export function DataProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => repository.load())
  const [storageError, setStorageError] = useState(null)
  const first = useRef(true)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    if (first.current) { first.current = false; return }
    try {
      repository.save(state)
      setStorageError(null)
    } catch {
      setStorageError('Penyimpanan browser penuh. Perubahan terakhir hanya tersimpan sampai halaman dimuat ulang. Kurangi jumlah atau ukuran foto.')
    }
  }, [state])

  // Laporan warga selalu masuk sebagai "pending". Tingkat keparahan dihitung
  // dari kerangka penilaian sebagai nilai indikatif sampai admin memutuskan.
  const submitReport = useCallback(async (form) => {
    const limited = consumeRateLimit('lapor', { max: 5, windowMs: 10 * 60 * 1000 })
    if (!limited.ok) {
      const err = new Error('Terlalu banyak laporan dari perangkat ini. Coba lagi beberapa menit lagi.')
      err.code = 'rate'
      throw err
    }
    await new Promise((r) => setTimeout(r, 900))
    const id = nextId(stateRef.current.locations, 'TA')
    const { level } = assess(form.assessment)
    const date = todayISO()
    const record = sanitizeLocation({
      id,
      name: clampText(form.name, LIMITS.name),
      province: form.province,
      regency: clampText(form.regency, LIMITS.regency),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      severity: level,
      verificationStatus: 'pending',
      affectedPopulation: Number(form.affectedPopulation),
      primaryCause: form.primaryCause,
      waterSource: form.waterSource,
      primaryProblem: form.primaryProblem,
      assessment: form.assessment,
      description: clampText(form.description, LIMITS.description),
      reportDate: date,
      photos: (form.photos || []).map(sanitizePhoto).filter(Boolean).slice(0, LIMITS.photos),
      video: null,
      reporter: form.reporter ? clampText(form.reporter, LIMITS.reporter) : null,
      history: [{ status: 'pending', date, note: STATUS.pending.long + '. Laporan diterima dari warga.' }],
      source: 'community',
    })
    if (!record || !inIndonesia(record.latitude, record.longitude) || record.name.length < 3 || record.description.length < 20) {
      throw new Error('Laporan belum lengkap atau tidak valid.')
    }
    // Tes penyimpanan lebih dulu supaya pelapor tahu bila gagal (misal foto terlalu besar).
    repository.save({ ...stateRef.current, locations: [...stateRef.current.locations, record] })
    dispatch({ type: 'addLocation', payload: record })
    return id
  }, [])

  const addLocation = useCallback((data) => {
    const id = nextId(stateRef.current.locations, 'TA')
    const date = todayISO()
    const record = sanitizeLocation({
      photos: [],
      ...data,
      id,
      reportDate: data.reportDate || date,
      verificationStatus: 'verified',
      history: [
        { status: 'verified', date, note: 'Lokasi ditambahkan langsung oleh admin dari hasil survei lapangan.' },
      ],
      source: 'admin',
    })
    if (!record) throw new Error('Lokasi tidak valid.')
    dispatch({ type: 'addLocation', payload: record })
    return id
  }, [])

  const updateLocation = useCallback((id, patch) => {
    const rec = stateRef.current.locations.find((r) => r.id === id)
    if (!rec) return
    const next = sanitizeLocation({ ...rec, ...patch, id: rec.id })
    if (!next) return
    dispatch({ type: 'updateLocation', id, patch: next })
  }, [])

  const setStatus = useCallback((id, status, note, patch = {}) => {
    const rec = stateRef.current.locations.find((r) => r.id === id)
    if (!rec || !STATUS[status]) return
    const entry = { status, date: todayISO(), note: clampText(note || STATUS[status].long, LIMITS.note) }
    const next = sanitizeLocation({ ...rec, ...patch, id: rec.id, verificationStatus: status, history: [...rec.history, entry] })
    if (!next) return
    dispatch({ type: 'updateLocation', id, patch: next })
  }, [])

  const saveInitiative = useCallback((data) => {
    const payload = sanitizeInitiative({ ...data, id: data.id || nextId(stateRef.current.initiatives, 'IN'), updatedAt: todayISO() })
    if (!payload) throw new Error('Inisiatif tidak valid.')
    dispatch({ type: 'upsertInitiative', payload })
    return payload.id
  }, [])

  const resetDemo = useCallback(() => dispatch({ type: 'reset', payload: repository.reset() }), [])

  const value = useMemo(
    () => ({
      locations: state.locations,
      initiatives: state.initiatives,
      storageError,
      submitReport,
      addLocation,
      updateLocation,
      setStatus,
      saveInitiative,
      resetDemo,
    }),
    [state, storageError, submitReport, addLocation, updateLocation, setStatus, saveInitiative, resetDemo],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData harus dipakai di dalam DataProvider')
  return ctx
}
