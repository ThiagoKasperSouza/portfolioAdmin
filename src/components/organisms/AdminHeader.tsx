import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/atoms/Button'

export function AdminHeader() {
  const { user, logout } = useAuth()

  return (
    <header className="topbar">
      <span className="topbar__context">Área administrativa</span>
      <div className="topbar__user">
        {user?.email && <span className="topbar__email">{user.email}</span>}
        <Button variant="ghost" size="sm" onClick={logout}>
          Sair
        </Button>
      </div>
    </header>
  )
}
