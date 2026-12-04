export default function StatTile({ label, value, note, tone = 'light', className = '' }) {
  const dark = tone === 'dark'
  return (
    <div className={className}>
      <div className={`serif-num text-[2.25rem] leading-none sm:text-[2.75rem] ${dark ? 'text-ink' : 'text-ink'}`}>{value}</div>
      <div className={`mt-2 text-sm font-medium ${dark ? 'text-ink/90' : 'text-ink'}`}>{label}</div>
      {note && <div className={`mt-0.5 text-xs leading-snug ${dark ? 'text-ink/60' : 'text-ink-faint'}`}>{note}</div>}
    </div>
  )
}
