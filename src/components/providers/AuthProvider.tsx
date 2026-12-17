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

type AuthContextValue = {
  status: 'loading' | 'signedIn' | 'signedOut'
  userId: string | null
  signInWithGoogle: () => Promise<void>
  signInWithCognito: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthContextValue['status']>('loading')
  const [userId, setUserId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const user = await getCurrentUser() // throws when nobody is signed in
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
