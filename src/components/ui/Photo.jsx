import { useState } from 'react'

const WIDTHS = [640, 1080, 1600, 2400]

// Foto responsif (srcset HD) dengan pengganti garis kontur bila gagal dimuat atau offline.
// `photo` berasal dari config/media.js. `priority` untuk foto di atas lipatan (hero).
export default function Photo({ photo, src, alt, className = '', imgClassName = '', sizes = '100vw', priority = false, overlay }) {
  const [state, setState] = useState(photo || src ? 'loading' : 'error')
  const url = photo ? photo.src(photo.widths ? photo.widths[photo.widths.length - 1] : 1600) : src
  const srcSet = photo ? (photo.widths || WIDTHS).map((w) => `${photo.src(w)} ${w}w`).join(', ') : undefined
  const label = alt ?? photo?.alt ?? ''
  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative '}overflow-hidden bg-ocean ${className}`}>
      {state !== 'ok' && <ContourArt label={state === 'error' ? label : undefined} />}
      {state !== 'error' && (
        <img
          src={url}
          srcSet={srcSet}
          sizes={sizes}
          alt={label}
          loading={priority ? 'eager' : 'lazy'}
          // React 18 belum mengenal fetchPriority; atribut HTML huruf kecil diteruskan apa adanya.
          // eslint-disable-next-line react/no-unknown-property
          fetchpriority={priority ? 'high' : undefined}
          decoding="async"
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${state === 'ok' ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
        />
      )}
      {overlay}
    </div>
  )
}

export function PhotoCredit({ photo, className = '', inverse = true }) {
  if (!photo) return null
  if (photo.local) return <span className={`text-2xs ${inverse ? 'text-ink/60' : 'text-ink-faint'} ${className}`}>Foto: {photo.credit}</span>
  return (
    <a href={photo.href} target="_blank" rel="noopener noreferrer" className={`text-2xs underline-offset-2 hover:underline ${inverse ? 'text-ink/60 hover:text-ink' : 'text-ink-faint hover:text-ink'} ${className}`}>
      Foto: {photo.credit} / Unsplash
    </a>
  )
}

export function ContourArt({ label, seed = 3 }) {
  const lines = Array.from({ length: 14 }, (_, i) => i)
  return (
    <div className="absolute inset-0" role={label ? 'img' : undefined} aria-label={label}>
      <svg className="h-full w-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="400" height="300" fill="#ECE7DB" />
        {lines.map((i) => (
          <path
            key={i}
            d={`M-20 ${40 + i * 18} C 80 ${10 + i * 18 + ((i * seed) % 5) * 9}, 160 ${70 + i * 17}, 240 ${35 + i * 18} S 380 ${60 + i * 16}, 430 ${30 + i * 19}`}
            fill="none"
            stroke={i % 4 === 0 ? '#203B32' : '#B5BFA3'}
            strokeOpacity={i % 4 === 0 ? 0.55 : 0.35}
            strokeWidth={i % 4 === 0 ? 1.4 : 1}
          />
        ))}
      </svg>
    </div>
  )
}
