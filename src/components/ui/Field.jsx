import { useId } from 'react'
import { AlertCircle } from 'lucide-react'

// Pembungkus input dengan label, petunjuk, dan pesan galat yang terhubung lewat aria-describedby.
export default function Field({ label, hint, error, required, children, className = '' }) {
  const id = useId()
  const hintId = `${id}-hint`
  const errId = `${id}-err`
  const describedBy = [hint && hintId, error && errId].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.8125rem] font-semibold text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger" aria-hidden>*</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined, 'aria-required': required || undefined })}
      {hint && !error && <p id={hintId} className="mt-1.5 text-xs text-ink-faint">{hint}</p>}
      {error && (
        <p id={errId} className="mt-1.5 flex items-start gap-1 text-xs font-medium text-danger">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  )
}
