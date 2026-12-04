import { glyphInner } from '../../lib/markerShapes'

// Bentuk yang sama dengan penanda di peta: lingkaran (rendah), belah ketupat (sedang),
// segitiga (tinggi), lingkaran putus-putus (belum terverifikasi).
export default function SeverityGlyph({ kind, size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" className={`shrink-0 ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: glyphInner(kind) }} />
  )
}
