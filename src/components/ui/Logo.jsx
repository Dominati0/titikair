// Tanda: tetes air yang dibelah garis horizon, seperti titik pada peta. Satu warna, tanpa gradien.
export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true" className="text-aqua">
        <path d="M11 1.5C6.8 7 3 11.6 3 16.2a8 8 0 0 0 16 0C19 11.6 15.2 7 11 1.5z" fill="currentColor" />
        <path d="M5.2 17.4h11.6" stroke="rgb(var(--canvas))" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="11" cy="13.2" r="1.7" fill="rgb(var(--canvas))" />
      </svg>
      <span className="font-serif text-[1.375rem] leading-none tracking-[-0.01em] text-ink">TitikAir</span>
    </span>
  )
}
