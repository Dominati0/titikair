import { Component } from 'react'

// Menangkap kesalahan render agar jejak internal tidak tampil ke pengguna.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="grid min-h-screen place-items-center bg-paper px-5">
          <div className="max-w-md text-center">
            <h1 className="text-2xl">Halaman tidak dapat ditampilkan</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">Terjadi kesalahan saat memuat tampilan. Muat ulang halaman untuk mencoba lagi.</p>
            <button type="button" className="mt-6 inline-flex h-10 items-center rounded bg-forest px-4 text-sm font-medium text-onaccent" onClick={() => window.location.reload()}>
              Muat ulang
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
