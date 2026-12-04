import { Navigate } from 'react-router-dom'
import { AuthLayout } from '@/components/templates/AuthLayout'
import { LoginForm } from '@/components/organisms/LoginForm'
import { useAuth } from '@/context/AuthContext'

export function LoginPage() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to="/" replace />

  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  )
}
