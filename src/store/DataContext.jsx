import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { repository } from './repository'
import { assess } from '../lib/assessment'
import { STATUS } from '../lib/constants'
import { todayISO } from '../lib/format'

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
    await new Promise((r) => setTimeout(r, 900))
    const id = nextId(stateRef.current.locations, 'TA')
    const { level } = assess(form.assessment)
    const date = todayISO()
    const record = {
      id,
      name: form.name.trim(),
      province: form.province,
      regency: form.regency.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      severity: level,
      verificationStatus: 'pending',
      affectedPopulation: Number(form.affectedPopulation),
      primaryCause: form.primaryCause,
      waterSource: form.waterSource,
      primaryProblem: form.primaryProblem,
      assessment: form.assessment,
      description: form.description.trim(),
      reportDate: date,
      photos: form.photos,
      video: form.video || null,
      reporter: form.reporter?.trim() || null,
      history: [{ status: 'pending', date, note: STATUS.pending.long + '. Laporan diterima dari warga.' }],
      source: 'community',
    }
    // Tes penyimpanan lebih dulu supaya pelapor tahu bila gagal (misal foto terlalu besar).
    repository.save({ ...stateRef.current, locations: [...stateRef.current.locations, record] })
    dispatch({ type: 'addLocation', payload: record })
    return id
  }, [])

  const addLocation = useCallback((data) => {
    const id = nextId(stateRef.current.locations, 'TA')
    const date = todayISO()
    const record = {
      photos: [],
      ...data,
      id,
      reportDate: data.reportDate || date,
      verificationStatus: 'verified',
      history: [
        { status: 'verified', date, note: 'Lokasi ditambahkan langsung oleh admin dari hasil survei lapangan.' },
      ],
      source: 'admin',
    }
    dispatch({ type: 'addLocation', payload: record })
    return id
  }, [])

  const updateLocation = useCallback((id, patch) => dispatch({ type: 'updateLocation', id, patch }), [])

  const setStatus = useCallback((id, status, note, patch = {}) => {
    const rec = stateRef.current.locations.find((r) => r.id === id)
    if (!rec) return
    const entry = { status, date: todayISO(), note: note || STATUS[status].long }
    dispatch({ type: 'updateLocation', id, patch: { ...patch, verificationStatus: status, history: [...rec.history, entry] } })
  }, [])

  const saveInitiative = useCallback((data) => {
    const payload = { ...data, id: data.id || nextId(stateRef.current.initiatives, 'IN'), updatedAt: todayISO() }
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
