import { renderHook } from '@testing-library/react-native'

import { useAuth } from '@/components/providers/AuthProvider'
import { backendDeckService } from '@/services/backendDeckService'
import { guestDeckService } from '@/services/guestDeckService'

import { useDeckService } from './useDeckService'

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest'),
)
jest.mock('@/components/providers/AuthProvider', () => ({
  useAuth: jest.fn(),
}))

const mockUseAuth = jest.mocked(useAuth)

function withStatus(status: ReturnType<typeof useAuth>['status']) {
  mockUseAuth.mockReturnValue({
    status,
    userId: status === 'signedIn' ? 'user-1' : null,
    signInWithGoogle: jest.fn(),
    signInWithCognito: jest.fn(),
    signOut: jest.fn(),
    continueAsGuest: jest.fn(),
  })
}

describe('useDeckService', () => {
  it('uses the backend service for a signed-in user', async () => {
    withStatus('signedIn')
    const { result } = await renderHook(() => useDeckService())

    expect(result.current).toBe(backendDeckService)
  })

  it('uses the on-device service for a guest', async () => {
    withStatus('guest')
    const { result } = await renderHook(() => useDeckService())

    expect(result.current).toBe(guestDeckService)
  })
})
