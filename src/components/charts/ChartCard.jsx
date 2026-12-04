import { useState } from 'react'
import { BarChart3, Table2 } from 'lucide-react'

// Kartu grafik dengan tampilan tabel sebagai padanan yang dapat diakses.
export default function ChartCard({ title, subtitle, table, children, className = '', action }) {
  const [view, setView] = useState('chart')
  return (
    <section data-reveal className={`spot flex flex-col rounded-md border border-line bg-ivory ${className}`} aria-label={title}>
      <header className="flex items-start justify-between gap-3 px-5 pb-1 pt-5">
        <div>
          <h2 className="font-sans text-[0.9375rem] font-semibold leading-snug">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs leading-relaxed text-ink-faint">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {action}
          {table && (
            <div className="flex rounded border border-line p-0.5" role="group" aria-label="Tampilan">
              <button onClick={() => setView('chart')} aria-pressed={view === 'chart'} className={`grid h-6 w-7 place-items-center rounded-sm ${view === 'chart' ? 'bg-aqua/15 text-aqua' : 'text-ink-faint hover:text-ink'}`} aria-label="Tampilkan grafik"><BarChart3 className="h-3.5 w-3.5" /></button>
              <button onClick={() => setView('table')} aria-pressed={view === 'table'} className={`grid h-6 w-7 place-items-center rounded-sm ${view === 'table' ? 'bg-aqua/15 text-aqua' : 'text-ink-faint hover:text-ink'}`} aria-label="Tampilkan tabel"><Table2 className="h-3.5 w-3.5" /></button>
            </div>
          )}
        </div>
      </header>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
        {view === 'chart' || !table ? children : (
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-ivory">
                <tr className="border-b border-line">{table.columns.map((c, i) => <th key={c} className={`py-2 font-semibold text-ink-soft ${i ? 'text-right' : ''}`}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b border-line last:border-0">{r.map((v, j) => <td key={j} className={`tnum py-2 ${j ? 'text-right' : 'font-medium'}`}>{v}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
