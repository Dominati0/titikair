/** @type {import('tailwindcss').Config} */
// Warna permukaan dan teks memakai CSS variable sehingga satu bagian bisa beralih ke tema terang
// cukup dengan kelas .theme-light (lihat index.css). Nama lama (paper, ivory, ink) dipertahankan
// agar komponen tidak perlu ditulis ulang: paper = kanvas, ivory = permukaan 1, raised = permukaan 2.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: v('canvas'),
        ivory: v('surface'),
        raised: v('raised'),
        ink: { DEFAULT: v('ink'), soft: v('ink-soft'), faint: v('ink-faint') },
        line: 'rgb(var(--line) / 0.1)',
        // Aksen ikut variabel tema: hijau hutan di bagian terang, pasir di pita gelap (.theme-deep).
        forest: v('accent'),
        aqua: { DEFAULT: v('accent'), soft: v('accent-soft') },
        cyan: v('accent-2'),
        onaccent: v('onaccent'),
        night: v('canvas'),
        ocean: v('surface'),
        slate: { blue: v('raised') },
        surface: v('surface'),
        emerald: { DEFAULT: '#2F6B4A', deep: 'rgb(var(--link) / <alpha-value>)' },
        mint: v('accent-soft'),
        // Palet tetap (tidak ikut tema)
        navy: '#252824',
        charcoal: '#252824',
        pine: '#203B32',
        olive: '#78866B',
        earth: '#96765B',
        clay: { DEFAULT: '#C66B4E', deep: '#A9543A' },
        // Teks peringatan/galat: terakota yang digelapkan agar kontras >= 4,5:1 di atas ivory
        danger: '#A4442D',
        sand: { DEFAULT: '#DED7C8', soft: '#ECE7DB' },
        sky: { DEFAULT: '#B5BFA3', soft: '#ECE7DB' },
        sev: { low: '#3F8A5E', medium: '#D29A2E', high: '#C4553A', pending: '#8A877C' },
      },
      fontFamily: {
        sans: ['"DM Sans Variable"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader Variable"', 'Georgia', 'serif'],
      },
      fontSize: {
        '2xs': ['0.75rem', { lineHeight: '1.05rem' }],
      },
      borderRadius: { DEFAULT: '4px', sm: '3px', md: '6px', lg: '10px' },
      boxShadow: {
        float: '0 1px 2px rgba(37,40,36,0.06), 0 8px 20px -12px rgba(37,40,36,0.22)',
        panel: '0 1px 2px rgba(37,40,36,0.06), 0 22px 48px -24px rgba(37,40,36,0.32)',
        glow: '0 0 0 1px rgb(var(--accent) / 0.18)',
      },
      maxWidth: { page: '1240px' },
      keyframes: {
        'slide-in': { from: { transform: 'translateX(24px)', opacity: 0 }, to: { transform: 'none', opacity: 1 } },
        'slide-up': { from: { transform: 'translateY(24px)', opacity: 0 }, to: { transform: 'none', opacity: 1 } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'page-in': { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        'drop-in': { from: { opacity: 0, transform: 'translateY(-4px) scale(.98)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: {
        'slide-in': 'slide-in .28s cubic-bezier(.2,.8,.2,1)',
        'slide-up': 'slide-up .3s cubic-bezier(.2,.8,.2,1)',
        'fade-in': 'fade-in .2s ease-out',
        'page-in': 'page-in .35s cubic-bezier(.2,.8,.2,1)',
        'drop-in': 'drop-in .16s cubic-bezier(.2,.8,.2,1)',
      },
    },
  },
  plugins: [],
}
