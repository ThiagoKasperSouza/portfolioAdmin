import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { AdminLayout } from '@/components/templates/AdminLayout'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { SobrePage } from '@/pages/SobrePage'
import { CategoriasPage } from '@/pages/CategoriasPage'
import { ProjetosPage } from '@/pages/ProjetosPage'
import { ProjectEditorPage } from '@/pages/ProjectEditorPage'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="sobre" element={<SobrePage />} />
            <Route path="categorias" element={<CategoriasPage />} />
            <Route path="projetos" element={<ProjetosPage />} />
            <Route path="projetos/novo" element={<ProjectEditorPage />} />
            <Route path="projetos/:id" element={<ProjectEditorPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
