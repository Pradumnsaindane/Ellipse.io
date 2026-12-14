import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError } from './api'
import { AuthContext } from './auth-context'
import type { User } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const result = await api.me()
      setUser(result.user)
    } catch {
      setUser(null)
    } finally {
      queueMicrotask(() => setLoading(false))
    }
  }, [])

  useEffect(() => {
    // Auth bootstrap must update state once on mount; there is no event to derive it from.
    // eslint-disable-next-line react/set-state-in-effect
    void refresh()
  }, [refresh])

  const login = useCallback(
    async (email: string, password: string, turnstileToken?: string) => {
      const result = await api.login(email, password, turnstileToken)
      setUser(result.user)
      return result.user
    },
    [],
  )

  const register = useCallback(
    async (name: string, email: string, password: string, turnstileToken?: string) => {
      const result = await api.register(name, email, password, turnstileToken)
      setUser(result.user)
      return result.user
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
    }
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
