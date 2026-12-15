import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, setUnauthorizedHandler } from './api'
import { AuthContext } from './auth-context'
import type { User } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [demoMode, setDemoMode] = useState(false)
  const [emailVerificationRequired, setEmailVerificationRequired] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const result = await api.me()
      setUser(result.user)
      setDemoMode(result.demoMode)
      setEmailVerificationRequired(result.emailVerificationRequired)
    } catch (error) {
      // A network blip or 5xx must not sign anyone out. Only an explicit auth
      // rejection clears the session.
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        setUser(null)
        setDemoMode(false)
        setEmailVerificationRequired(true)
      }
    } finally {
      queueMicrotask(() => setLoading(false))
    }
  }, [])

  useEffect(() => {
    // Auth bootstrap must update state once on mount; there is no event to derive it from.
    // eslint-disable-next-line react/set-state-in-effect
    void refresh()
  }, [refresh])

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    return () => setUnauthorizedHandler(null)
  }, [])

  useEffect(() => {
    // Re-check when the tab regains focus so a logout in another tab is noticed.
    const revalidate = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    window.addEventListener('focus', revalidate)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      window.removeEventListener('focus', revalidate)
      document.removeEventListener('visibilitychange', revalidate)
    }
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

  const resendVerification = useCallback(async () => {
    await api.resendVerification()
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch {
      // The local session must be cleared even if the network call fails, so
      // the UI never stays stuck in a signed-in state.
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      demoMode,
      emailVerificationRequired,
      login,
      register,
      logout,
      refresh,
      resendVerification,
    }),
    [user, loading, demoMode, emailVerificationRequired, login, register, logout, refresh, resendVerification],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
