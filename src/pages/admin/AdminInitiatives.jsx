import { useState } from 'react'
import { Plus, Pencil, Trash2, HandHeart } from 'lucide-react'
import { useData } from '../../store/DataContext'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Field from '../../components/ui/Field'
import EmptyState from '../../components/ui/EmptyState'
import { InitiativeStatus } from '../InitiativesPage'
import { INITIATIVE_STATUS } from '../../lib/constants'
import { isVerified } from '../../lib/selectors'
import { fmtNumber, fmtRupiahCompact, todayISO } from '../../lib/format'
import { LIMITS } from '../../lib/security'

const BLANK = { name: '', locationId: '', problem: '', solution: '', beneficiaries: '', fundingTarget: '', fundingRaised: 0, status: 'planned', partner: '', milestones: [] }

function InitiativeForm({ initial, onSave, onCancel }) {
  const { locations } = useData()
  const [f, setF] = useState({ ...BLANK, ...initial })
  const [errors, setErrors] = useState({})
  const [ms, setMs] = useState('')
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const options = locations.filter(isVerified)
  const save = () => {
    const e = {}
    if (f.name.trim().length < 4) e.name = 'Nama inisiatif minimal 4 huruf.'
    if (!f.locationId) e.locationId = 'Tautkan ke lokasi terverifikasi.'
    if (f.problem.trim().length < 10) e.problem = 'Jelaskan masalahnya.'
    if (f.solution.trim().length < 10) e.solution = 'Jelaskan solusi yang diusulkan.'
    if (!(Number(f.beneficiaries) > 0)) e.beneficiaries = 'Isi jumlah penerima manfaat.'
    if (!(Number(f.fundingTarget) > 0)) e.fundingTarget = 'Isi target pendanaan.'
    if (Number(f.fundingRaised) < 0) e.fundingRaised = 'Tidak boleh negatif.'
    else if (Number(f.fundingRaised) > Number(f.fundingTarget)) e.fundingRaised = 'Dana terkumpul melebihi target. Naikkan target bila memang bertambah.'
    setErrors(e)
    if (Object.keys(e).length) return
    onSave({ ...f, name: f.name.trim(), beneficiaries: Number(f.beneficiaries), fundingTarget: Number(f.fundingTarget), fundingRaised: Number(f.fundingRaised), partner: f.partner.trim() || 'Belum ditentukan' })
  }
  const addMs = () => { if (ms.trim().length < 3) return; set({ milestones: [...f.milestones, { label: ms.trim(), date: todayISO(), done: false }] }); setMs('') }
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama inisiatif" required error={errors.name} className="sm:col-span-2">{(p) => <input {...p} className="field" maxLength={LIMITS.initiativeName} value={f.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Lokasi" required error={errors.locationId}>{(p) => <select {...p} className="field" value={f.locationId} onChange={(e) => set({ locationId: e.target.value })}><option value="">Pilih lokasi terverifikasi</option>{options.map((l) => <option key={l.id} value={l.id}>{l.id}, {l.name}</option>)}</select>}</Field>
        <Field label="Status proyek">{(p) => <select {...p} className="field" value={f.status} onChange={(e) => set({ status: e.target.value })}>{Object.entries(INITIATIVE_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
        <Field label="Masalah" required error={errors.problem} className="sm:col-span-2">{(p) => <textarea {...p} rows={2} maxLength={LIMITS.initiativeText} className="field" value={f.problem} onChange={(e) => set({ problem: e.target.value })} />}</Field>
        <Field label="Solusi yang diusulkan" required error={errors.solution} className="sm:col-span-2">{(p) => <textarea {...p} rows={2} maxLength={LIMITS.initiativeText} className="field" value={f.solution} onChange={(e) => set({ solution: e.target.value })} />}</Field>
        <Field label="Penerima manfaat (jiwa)" required error={errors.beneficiaries}>{(p) => <input {...p} type="number" min="1" className="field tnum" value={f.beneficiaries} onChange={(e) => set({ beneficiaries: e.target.value })} />}</Field>
        <Field label="Mitra">{(p) => <input {...p} className="field" maxLength={LIMITS.partner} value={f.partner} onChange={(e) => set({ partner: e.target.value })} />}</Field>
        <Field label="Target dana (Rp)" required error={errors.fundingTarget} hint="Ilustrasi, tanpa pembayaran nyata">{(p) => <input {...p} type="number" min="0" step="1000000" className="field tnum" value={f.fundingTarget} onChange={(e) => set({ fundingTarget: e.target.value })} />}</Field>
        <Field label="Dana terkumpul (Rp)" error={errors.fundingRaised}>{(p) => <input {...p} type="number" min="0" step="1000000" className="field tnum" value={f.fundingRaised} onChange={(e) => set({ fundingRaised: e.target.value })} />}</Field>
      </div>
      <div>
        <p className="mb-2 text-[0.8125rem] font-semibold">Tahapan dan dokumentasi</p>
        <ul className="space-y-1.5">
          {f.milestones.map((m, i) => (
            <li key={i} className="flex items-center gap-2.5 rounded border border-line bg-ink/[.04] px-3 py-2 text-sm">
              <input type="checkbox" aria-label={`Tandai selesai: ${m.label}`} className="h-4 w-4" checked={m.done} onChange={() => set({ milestones: f.milestones.map((x, j) => (j === i ? { ...x, done: !x.done, date: !x.done ? todayISO() : x.date } : x)) })} />
              <span className="flex-1">{m.label}</span>
              <button onClick={() => set({ milestones: f.milestones.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded text-ink-faint hover:bg-sev-high/10 hover:text-danger" aria-label={`Hapus tahap ${m.label}`}><Trash2 className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2">
          <input aria-label="Tahap baru" className="field" maxLength={LIMITS.milestone} placeholder="Tambah tahap, misal: Uji kualitas air" value={ms} onChange={(e) => setMs(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMs() } }} />
          <Button variant="secondary" icon={Plus} onClick={addMs}>Tambah</Button>
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onCancel}>Batal</Button>
        <Button onClick={save}>{initial?.id ? 'Simpan perubahan' : 'Buat inisiatif'}</Button>
      </div>
    </div>
  )
}

export default function AdminInitiatives() {
  const { initiatives, locations, saveInitiative } = useData()
  const [editing, setEditing] = useState(null)
  const [flash, setFlash] = useState('')
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl">Inisiatif</h1>
          <p className="mt-1 text-sm text-ink-soft">Buat dan perbarui inisiatif, status proyek, serta progres pendanaan.</p>
        </div>
        <Button icon={Plus} onClick={() => setEditing({})}>Buat inisiatif</Button>
      </div>
      {flash && <p role="status" className="mt-4 rounded-sm bg-emerald/10 px-3 py-2.5 text-xs font-semibold text-emerald-deep">{flash}</p>}
      <div className="mt-6 overflow-x-auto rounded-md border border-line bg-ivory">
        {initiatives.length ? (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b border-line text-xs text-ink-soft"><th className="px-4 py-2.5 font-semibold">Inisiatif</th><th className="py-2.5 font-semibold">Status</th><th className="py-2.5 text-right font-semibold">Penerima</th><th className="py-2.5 pl-6 font-semibold">Pendanaan</th><th className="px-4 py-2.5"><span className="sr-only">Aksi</span></th></tr></thead>
            <tbody>
              {initiatives.map((i) => {
                const loc = locations.find((l) => l.id === i.locationId)
                const pct = i.fundingTarget ? Math.round((i.fundingRaised / i.fundingTarget) * 100) : 0
                return (
                  <tr key={i.id} className="border-b border-line last:border-0 hover:bg-ink/[.02]">
                    <td className="px-4 py-3"><span className="font-semibold">{i.name}</span><span className="block text-xs text-ink-faint">{i.id}, {loc ? `${loc.name}, ${loc.regency}` : 'lokasi tidak ditemukan'}</span></td>
                    <td className="py-3"><InitiativeStatus status={i.status} /></td>
                    <td className="tnum py-3 text-right text-xs font-semibold">{fmtNumber(i.beneficiaries)}</td>
                    <td className="py-3 pl-6">
                      <div className="flex items-center gap-2"><span className="h-1.5 w-24 rounded-full bg-ink/[.07]"><span className="block h-1.5 rounded-full bg-forest" style={{ width: `${Math.min(100, pct)}%` }} /></span><span className="tnum text-xs font-semibold">{pct}%</span></div>
                      <span className="tnum text-2xs text-ink-faint">{fmtRupiahCompact(i.fundingRaised)} / {fmtRupiahCompact(i.fundingTarget)}</span>
                    </td>
                    <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(i)}>Ubah</Button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : <EmptyState icon={HandHeart} title="Belum ada inisiatif" action={<Button size="sm" icon={Plus} onClick={() => setEditing({})}>Buat inisiatif</Button>} />}
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? `Ubah ${editing.name}` : 'Buat inisiatif'} wide>
        {editing && <InitiativeForm initial={editing} onCancel={() => setEditing(null)} onSave={(d) => { const id = saveInitiative(d); setFlash(`${d.name} tersimpan (${id}).`); setEditing(null) }} />}
      </Modal>
    </div>
  )
}
