import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { isSafeHref } from '../../lib/security'

const VARIANTS = {
  primary: 'bg-forest text-onaccent hover:bg-aqua-soft',
  accent: 'bg-forest text-onaccent hover:bg-aqua-soft',
  // Di atas foto: tombol ivory padat dan tombol bergaris
  light: 'bg-[#F5F2E9] text-charcoal hover:bg-white',
  outline: 'border border-[#F5F2E9]/70 text-[#F5F2E9] hover:border-[#F5F2E9] hover:bg-[#F5F2E9]/10',
  secondary: 'border border-ink/20 text-ink hover:border-ink/45 hover:bg-ink/[.04]',
  ghost: 'text-ink-soft hover:bg-ink/[.06] hover:text-ink',
  inverse: 'border border-ink/25 text-ink hover:border-ink/50 hover:bg-ink/[.06]',
  danger: 'border border-sev-high/40 text-danger hover:bg-sev-high/10',
}
const SIZES = {
  sm: 'h-8 px-3 text-[0.8125rem] gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-[0.9375rem] gap-2',
}

export default function Button({ to, href, variant = 'primary', size = 'md', loading = false, icon: Icon, iconRight: IconRight, className = '', children, disabled, ...rest }) {
  const cls = `inline-flex select-none items-center justify-center whitespace-nowrap rounded font-medium transition-[background-color,border-color,color,transform] duration-200 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`
  const content = (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden /> : null}
      {children}
      {IconRight && <IconRight className="h-4 w-4 shrink-0" aria-hidden />}
    </>
  )
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>
  if (href) return isSafeHref(href) ? <a href={href} className={cls} rel={rest.target === '_blank' ? 'noopener noreferrer' : rest.rel} {...rest}>{content}</a> : null
  return <button type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>{content}</button>
}
