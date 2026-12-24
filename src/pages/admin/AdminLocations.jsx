import { useMemo, useState } from 'react'
import { Plus, Search, Pencil, MapPinned } from 'lucide-react'
import { useData } from '../../store/DataContext'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Field from '../../components/ui/Field'
import EmptyState from '../../components/ui/EmptyState'
import { RecordSeverity, StatusBadge } from '../../components/ui/Badge'
import CoordinatePicker from '../../components/shared/CoordinatePicker'
import AssessmentEditor from './AssessmentEditor'
import { assess, populationBand } from '../../lib/assessment'
import { CAUSES, PROBLEMS, PROVINCES, WATER_SOURCES, INDONESIA_BOUNDS } from '../../lib/constants'
import { fmtCoord, fmtNumber } from '../../lib/format'
import { LIMITS } from '../../lib/security'

const BLANK = {
  name: '', province: '', regency: '', latitude: '', longitude: '', affectedPopulation: '',
  primaryCause: 'drought', waterSource: 'well', primaryProblem: 'scarcity', description: '',
  assessment: { availability: 1, distance: 1, quality: 1, frequency: 1, infrastructure: 1 }, severity: 'medium',
}

function LocationForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(() => ({ ...BLANK, ...initial, assessment: { ...BLANK.assessment, ...(initial?.assessment || {}) } }))
  const [errors, setErrors] = useState({})
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const save = () => {
    const e = {}
    if (f.name.trim().length < 3) e.name = 'Nama minimal 3 huruf.'
    if (!f.province) e.province = 'Pilih provinsi.'
    if (f.regency.trim().length < 3) e.regency = 'Isi kabupaten/kota.'
    const la = Number(f.latitude); const lo = Number(f.longitude)
    if (f.latitude === '' || !(la >= INDONESIA_BOUNDS.south && la <= INDONESIA_BOUNDS.north && lo >= INDONESIA_BOUNDS.west && lo <= INDONESIA_BOUNDS.east)) e.coords = 'Koordinat harus berada di wilayah Indonesia.'
    if (!(Number(f.affectedPopulation) >= 1)) e.pop = 'Isi jumlah warga terdampak.'
    if (f.description.trim().length < 10) e.description = 'Tulis deskripsi singkat kondisi.'
    setErrors(e)
    if (Object.keys(e).length) return
    onSave({
      ...f, name: f.name.trim(), regency: f.regency.trim(), description: f.description.trim(),
      latitude: la, longitude: lo, affectedPopulation: Number(f.affectedPopulation),
      assessment: { ...f.assessment, population: populationBand(f.affectedPopulation) },
    })
  }
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Nama lokasi" required error={errors.name} className="sm:col-span-3">{(p) => <input {...p} className="field" maxLength={LIMITS.name} value={f.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Provinsi" required error={errors.province}>{(p) => <select {...p} className="field" value={f.province} onChange={(e) => set({ province: e.target.value })}><option value="">Pilih</option>{PROVINCES.map((x) => <option key={x}>{x}</option>)}</select>}</Field>
        <Field label="Kabupaten/kota" required error={errors.regency}>{(p) => <input {...p} className="field" maxLength={LIMITS.regency} value={f.regency} onChange={(e) => set({ regency: e.target.value })} />}</Field>
        <Field label="Warga terdampak" required error={errors.pop}>{(p) => <input {...p} type="number" min="1" className="field tnum" value={f.affectedPopulation} onChange={(e) => set({ affectedPopulation: e.target.value })} />}</Field>
        <Field label="Penyebab">{(p) => <select {...p} className="field" value={f.primaryCause} onChange={(e) => set({ primaryCause: e.target.value })}>{Object.entries(CAUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
        <Field label="Sumber air">{(p) => <select {...p} className="field" value={f.waterSource} onChange={(e) => set({ waterSource: e.target.value })}>{Object.entries(WATER_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
        <Field label="Masalah utama">{(p) => <select {...p} className="field" value={f.primaryProblem} onChange={(e) => set({ primaryProblem: e.target.value })}>{Object.entries(PROBLEMS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
      </div>
      <div>
        <div className="mb-1.5 flex justify-between text-[0.8125rem] font-semibold"><span>Koordinat<span className="text-danger">*</span></span>{f.latitude !== '' && <span className="tnum text-xs font-normal text-ink-faint">{fmtCoord(f.latitude, f.longitude)}</span>}</div>
        <CoordinatePicker lat={f.latitude} lng={f.longitude} onPick={(la, lo) => set({ latitude: la, longitude: lo })} className="h-52" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input aria-label="Garis lintang" className="field tnum" placeholder="Lintang" value={f.latitude} onChange={(e) => set({ latitude: e.target.value })} aria-invalid={errors.coords ? 'true' : undefined} />
          <input aria-label="Garis bujur" className="field tnum" placeholder="Bujur" value={f.longitude} onChange={(e) => set({ longitude: e.target.value })} aria-invalid={errors.coords ? 'true' : undefined} />
        </div>
        {errors.coords && <p className="mt-1.5 text-xs font-medium text-danger">{errors.coords}</p>}
      </div>
      <div>
        <p className="mb-2 text-[0.8125rem] font-semibold">Penilaian dan klasifikasi</p>
        <AssessmentEditor assessment={f.assessment} population={f.affectedPopulation} severity={f.severity} onChange={(a) => set({ assessment: a, severity: initial?.id ? f.severity : assess({ ...a, population: populationBand(f.affectedPopulation) }).level })} onSeverity={(s) => set({ severity: s })} />
      </div>
      <Field label="Deskripsi kondisi" required error={errors.description}>{(p) => <textarea {...p} rows={3} maxLength={LIMITS.description} className="field" value={f.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onCancel}>Batal</Button>
        <Button onClick={save}>{initial?.id ? 'Simpan perubahan' : 'Tambah lokasi'}</Button>
      </div>
    </div>
  )
}

export default function AdminLocations() {
  const { locations, addLocation, updateLocation } = useData()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [flash, setFlash] = useState('')
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase()
    return locations.filter((r) => r.verificationStatus !== 'rejected').filter((r) => !k || `${r.id} ${r.name} ${r.regency} ${r.province}`.toLowerCase().includes(k))
  }, [locations, q])

  const onSave = (data) => {
    if (editing?.id) {
      const { id, history, verificationStatus, source, reportDate, photos, ...patch } = data // eslint-disable-line no-unused-vars
      updateLocation(editing.id, patch)
      setFlash(`${data.name} diperbarui.`)
    } else {
      const id = addLocation(data)
      setFlash(`${data.name} ditambahkan sebagai ${id} dengan status terverifikasi.`)
    }
    setEditing(null)
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl">Lokasi</h1>
          <p className="mt-1 text-sm text-ink-soft">Tambah lokasi dari survei lapangan, perbarui koordinat, atau ubah klasifikasi.</p>
        </div>
        <Button icon={Plus} onClick={() => setEditing({})}>Tambah lokasi</Button>
      </div>
      {flash && <p role="status" className="mt-4 rounded-sm bg-emerald/10 px-3 py-2.5 text-xs font-semibold text-emerald-deep">{flash}</p>}
      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
        <input type="search" aria-label="Cari lokasi" className="field pl-9" placeholder="Cari nama, kabupaten, atau ID" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="mt-4 overflow-x-auto rounded-md border border-line bg-ivory">
        {rows.length ? (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b border-line text-xs text-ink-soft">
              <th className="px-4 py-2.5 font-semibold">ID</th><th className="py-2.5 font-semibold">Lokasi</th><th className="py-2.5 font-semibold">Koordinat</th><th className="py-2.5 font-semibold">Tingkat</th><th className="py-2.5 font-semibold">Status</th><th className="py-2.5 text-right font-semibold">Warga</th><th className="px-4 py-2.5"><span className="sr-only">Aksi</span></th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0 hover:bg-ink/[.02]">
                  <td className="tnum px-4 py-3 text-xs font-semibold text-ink-faint">{r.id}</td>
                  <td className="py-3"><span className="font-semibold">{r.name}</span><span className="block text-xs text-ink-faint">{r.regency}, {r.province}</span></td>
                  <td className="tnum py-3 text-xs text-ink-soft">{fmtCoord(r.latitude, r.longitude)}</td>
                  <td className="py-3"><RecordSeverity record={r} size="sm" /></td>
                  <td className="py-3"><StatusBadge status={r.verificationStatus} size="sm" /></td>
                  <td className="tnum py-3 text-right text-xs font-semibold">{fmtNumber(r.affectedPopulation)}</td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(r)}>Ubah</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <EmptyState icon={MapPinned} title="Tidak ada lokasi yang cocok" />}
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? `Ubah ${editing.name}` : 'Tambah lokasi'} wide>
        {editing && <LocationForm initial={editing} onSave={onSave} onCancel={() => setEditing(null)} />}
      </Modal>
    </div>
  )
}
