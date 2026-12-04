import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, tokenStore, UNAUTHORIZED_EVENT, userStore } from '@/lib/api'
import type { Admin } from '@/types'

interface AuthContextValue {
  user: Admin | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => tokenStore.get())
  const [user, setUser] = useState<Admin | null>(() => userStore.get())

  const logout = useCallback(() => {
    tokenStore.clear()
    userStore.clear()
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout)
  }, [logout])

  const login = useCallback(async (email: string, password: string) => {
    const { token: newToken, admin } = await api.auth.login(email, password)
    tokenStore.set(newToken)
    userStore.set(admin)
    setToken(newToken)
    setUser(admin)
  }, [])

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(token), login, logout }),
    [user, token, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>.')
  }
  return context
}
