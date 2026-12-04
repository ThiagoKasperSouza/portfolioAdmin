import type { ReactNode } from 'react'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-layout">
      <div className="auth-layout__panel">
        <div className="auth-layout__brand">
          <span className="auth-layout__mark">P</span>
          <span>Portfólio · Admin</span>
        </div>
        {children}
        <p className="auth-layout__footer">Painel administrativo do portfólio</p>
      </div>
    </main>
  )
}
