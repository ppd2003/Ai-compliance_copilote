import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useStore } from './store'
import AppLayout from './components/layout/AppLayout'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import AnalyzePage from './pages/AnalyzePage'
import ResultsPage from './pages/ResultsPage'
import HistoryPage from './pages/HistoryPage'
import ProjectsPage from './pages/ProjectsPage'
import SettingsPage from './pages/SettingsPage'
import './styles/global.css'

// Hydration guard — wait for Zustand to finish reading localStorage
// before deciding whether the user is logged in.
// Without this, RequireAuth briefly sees null token → redirects to /auth
// even when user IS logged in.
function useHydrated() {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    // useStore.persist.hasHydrated() is set to true once localStorage is read
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true))
    // Also handle already-hydrated case (fast loads)
    if (useStore.persist.hasHydrated()) setHydrated(true)
    return unsub
  }, [])
  return hydrated
}

function RequireAuth({ children }) {
  const hydrated = useHydrated()
  const { accessToken } = useStore()

  // Still loading from localStorage — show nothing (no flash redirect)
  if (!hydrated) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--bg-primary)',
      }}>
        <div style={{
          width: 32, height: 32,
          border: '3px solid var(--border)',
          borderTopColor: 'var(--navy-light)',
          borderRadius: '50%',
          animation: 'spin 0.7s linear infinite',
        }} />
      </div>
    )
  }

  if (!accessToken) return <Navigate to="/auth" replace />
  return <AppLayout>{children}</AppLayout>
}

export default function App() {
  const { initTheme } = useStore()

  useEffect(() => { initTheme() }, [])

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            fontSize: '0.84rem',
            borderRadius: '10px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="/projects" element={<RequireAuth><ProjectsPage /></RequireAuth>} />
        <Route path="/analyze" element={<RequireAuth><AnalyzePage /></RequireAuth>} />
        <Route path="/results/:id" element={<RequireAuth><ResultsPage /></RequireAuth>} />
        <Route path="/history" element={<RequireAuth><HistoryPage /></RequireAuth>} />
        <Route path="/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
