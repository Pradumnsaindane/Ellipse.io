import { createContext, useContext } from 'react'
import type { User } from './types'

export interface AuthContextValue {
  user: User | null
  loading: boolean
  /** True when the API auto-signs visitors in as the demo founder. */
  demoMode: boolean
  /** False only while the temporary optional-verification mode is enabled. */
  emailVerificationRequired: boolean
  login: (email: string, password: string, turnstileToken?: string) => Promise<User>
  register: (
    name: string,
    email: string,
    password: string,
    turnstileToken?: string,
  ) => Promise<User>
  logout: () => Promise<void>
  refresh: () => Promise<void>
  resendVerification: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
