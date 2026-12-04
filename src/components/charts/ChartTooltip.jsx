// Tooltip seragam untuk semua grafik Recharts.
export default function ChartTooltip({ active, payload, label, title, rows }) {
  if (!active || !payload?.length) return null
  const items = rows ? rows(payload) : payload.map((p) => ({ color: p.color || p.payload?.fill, label: p.name, value: p.value }))
  return (
    <div className="min-w-[10rem] rounded-md border border-line bg-raised px-3 py-2.5 text-ink shadow-panel">
      <p className="mb-1.5 text-xs font-semibold">{title ? title(payload, label) : label}</p>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2 text-2xs">
            {it.color && <span className="h-2 w-2 rounded-full" style={{ background: it.color }} />}
            <span className="flex-1 text-ink-soft">{it.label}</span>
            <span className="tnum font-semibold">{it.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const AXIS = { tick: { fill: '#6E7267', fontSize: 12 }, axisLine: false, tickLine: false }
export const GRID = { stroke: 'rgba(37,40,36,.08)' }
export const ANIM = { animationDuration: 650, animationEasing: 'ease-out' }
