import { lazy, Suspense } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import { DataProvider } from './store/DataContext'
import Layout from './components/layout/Layout'
import HomePage from './pages/HomePage'
const MapPage = lazy(() => import('./pages/MapPage'))
const ReportPage = lazy(() => import('./pages/ReportPage'))
const StatsPage = lazy(() => import('./pages/StatsPage'))
const InitiativesPage = lazy(() => import('./pages/InitiativesPage'))
const EducationPage = lazy(() => import('./pages/EducationPage'))
const ArticlePage = lazy(() => import('./pages/EducationPage').then((m) => ({ default: m.ArticlePage })))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const AdminPage = lazy(() => import('./pages/admin/AdminPage'))
import NotFoundPage from './pages/NotFoundPage'

function PageSkeleton() {
  return (
    <div className="page animate-pulse py-16" aria-busy="true" aria-label="Memuat halaman">
      <div className="h-9 w-2/3 max-w-md rounded bg-ink/[.07]" />
      <div className="mt-4 h-4 w-full max-w-xl rounded bg-ink/[.05]" />
      <div className="mt-2 h-4 w-5/6 max-w-lg rounded bg-ink/[.05]" />
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <div className="h-64 rounded-md bg-ink/[.05]" />
        <div className="h-64 rounded-md bg-ink/[.05]" />
      </div>
    </div>
  )
}

// HashRouter dipilih agar prototipe bisa di-hosting statis di mana pun tanpa konfigurasi rewrite.
export default function App() {
  return (
    <DataProvider>
      <HashRouter>
        <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="lapor" element={<ReportPage />} />
            <Route path="statistik" element={<StatsPage />} />
            <Route path="inisiatif" element={<InitiativesPage />} />
            <Route path="edukasi" element={<EducationPage />} />
            <Route path="edukasi/:slug" element={<ArticlePage />} />
            <Route path="tentang" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route element={<Layout bare />}>
            <Route path="peta" element={<MapPage />} />
          </Route>
          <Route path="admin" element={<AdminPage />} />
        </Routes>
        </Suspense>
      </HashRouter>
    </DataProvider>
  )
}
