export default function EmptyState({ icon: Icon, title, children, action, compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? 'px-4 py-8' : 'px-6 py-14'}`}>
      {Icon && (
        <div className="mb-3 grid h-11 w-11 place-items-center rounded-full border border-dashed border-ink/25 text-ink-faint">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      )}
      <p className="text-sm font-semibold text-ink">{title}</p>
      {children && <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-faint">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
