import {
  signOut as amplifySignOut,
  getCurrentUser,
  signInWithRedirect,
} from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

type AuthStatus = 'loading' | 'signedIn' | 'signedOut' | 'guest'

type AuthContextValue = {
  status: AuthStatus
  userId: string | null
  signInWithGoogle: () => Promise<void>
  signInWithCognito: () => Promise<void>
  signOut: () => Promise<void>
  continueAsGuest: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [userId, setUserId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const user = await getCurrentUser()
      setUserId(user.userId)
      setStatus('signedIn')
    } catch {
      setUserId(null)
      setStatus('signedOut')
    }
  }, [])

  useEffect(() => {
    refresh()
    const stopListening = Hub.listen('auth', ({ payload }) => {
      switch (payload.event) {
        case 'signedIn':
        case 'signedOut':
        case 'signInWithRedirect':
        case 'tokenRefresh_failure':
          refresh()
          break
      }
    })
    return stopListening
  }, [refresh])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      userId,
      signInWithCognito: () => signInWithRedirect(),
      signInWithGoogle: () => signInWithRedirect({ provider: 'Google' }),
      signOut: () => amplifySignOut(),
      continueAsGuest: () => {
        setUserId(null)
        setStatus('guest')
      },
    }),
    [status, userId],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
