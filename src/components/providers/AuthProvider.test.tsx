import { act, renderHook, waitFor } from '@testing-library/react-native'
import { getCurrentUser, signInWithRedirect, signOut } from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth } from './AuthProvider'

jest.mock('aws-amplify/auth', () => ({
  getCurrentUser: jest.fn(),
  signInWithRedirect: jest.fn(),
  signOut: jest.fn(),
}))
jest.mock('aws-amplify/utils', () => ({
  Hub: { listen: jest.fn() },
}))

type AmplifyUser = Awaited<ReturnType<typeof getCurrentUser>>
type HubListener = (capsule: { payload: { event: string } }) => void

const mockGetCurrentUser = jest.mocked(getCurrentUser)
const mockSignInWithRedirect = jest.mocked(signInWithRedirect)
const mockSignOut = jest.mocked(signOut)
const mockHubListen = Hub.listen as unknown as jest.Mock

let emitHubEvent: (event: string) => void
let stopListening: jest.Mock

beforeEach(() => {
  stopListening = jest.fn()
  mockHubListen.mockImplementation(
    (_channel: string, listener: HubListener) => {
      emitHubEvent = event => listener({ payload: { event } })
      return stopListening
    },
  )
  mockSignInWithRedirect.mockResolvedValue(undefined)
  mockSignOut.mockResolvedValue(undefined)
})

const fakeUser = (userId: string) =>
  ({ userId, username: `${userId}-name` }) as AmplifyUser
const sessionExists = (userId: string) =>
  mockGetCurrentUser.mockResolvedValue(fakeUser(userId))
const noSession = () =>
  mockGetCurrentUser.mockRejectedValue(
    new Error('User needs to be authenticated'),
  )

const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
)
const renderAuth = () => renderHook(() => useAuth(), { wrapper })

async function renderSettled() {
  const utils = await renderAuth()
  await waitFor(() => expect(utils.result.current.status).not.toBe('loading'))
  return utils
}

describe('useAuth', () => {
  it('throws when used outside the provider', async () => {
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {})

    await expect(renderHook(useAuth)).rejects.toThrow(
      'useAuth must be used inside <AuthProvider>',
    )

    consoleError.mockRestore()
  })
})

describe('startup session check', () => {
  it('stays in loading until the check finishes', async () => {
    let finish!: (user: AmplifyUser) => void
    mockGetCurrentUser.mockReturnValue(
      new Promise<AmplifyUser>(resolve => {
        finish = resolve
      }),
    )

    const { result } = await renderAuth()
    expect(result.current.status).toBe('loading')
    expect(result.current.userId).toBeNull()

    await act(async () => {
      finish(fakeUser('user-1'))
    })
    expect(result.current.status).toBe('signedIn')
  })

  it('is signedIn with the user id when a session exists', async () => {
    sessionExists('user-1')

    const { result } = await renderSettled()

    expect(result.current.status).toBe('signedIn')
    expect(result.current.userId).toBe('user-1')
  })

  it('is signedOut with no user id when there is no session', async () => {
    noSession()

    const { result } = await renderSettled()

    expect(result.current.status).toBe('signedOut')
    expect(result.current.userId).toBeNull()
  })
})

describe('Hub auth events', () => {
  it('subscribes to the auth channel and unsubscribes on unmount', async () => {
    noSession()
    const { unmount } = await renderSettled()

    expect(mockHubListen).toHaveBeenCalledTimes(1)
    expect(mockHubListen).toHaveBeenCalledWith('auth', expect.any(Function))
    expect(stopListening).not.toHaveBeenCalled()

    await unmount()

    expect(stopListening).toHaveBeenCalledTimes(1)
  })

  it.each([
    'signedIn',
    'signedOut',
    'signInWithRedirect',
    'tokenRefresh_failure',
  ])('rechecks the session on the "%s" event', async event => {
    noSession()
    const { result } = await renderSettled()
    expect(mockGetCurrentUser).toHaveBeenCalledTimes(1)

    sessionExists('user-1')
    await act(async () => {
      emitHubEvent(event)
    })

    await waitFor(() => expect(result.current.status).toBe('signedIn'))
    expect(result.current.userId).toBe('user-1')
    expect(mockGetCurrentUser).toHaveBeenCalledTimes(2)
  })

  it.each(['tokenRefresh', 'customOAuthState'])(
    'ignores the "%s" event',
    async event => {
      noSession()
      await renderSettled()

      await act(async () => {
        emitHubEvent(event)
      })

      expect(mockGetCurrentUser).toHaveBeenCalledTimes(1)
    },
  )

  it.each(['signedOut', 'tokenRefresh_failure'])(
    'drops a signed-in user to signedOut on the "%s" event',
    async event => {
      sessionExists('user-1')
      const { result } = await renderSettled()
      expect(result.current.status).toBe('signedIn')

      noSession()
      await act(async () => {
        emitHubEvent(event)
      })

      await waitFor(() => expect(result.current.status).toBe('signedOut'))
      expect(result.current.userId).toBeNull()
    },
  )
})

describe('sign-in and sign-out actions', () => {
  it('signInWithGoogle starts the redirect with the Google provider', async () => {
    noSession()
    const { result } = await renderSettled()

    await act(async () => {
      await result.current.signInWithGoogle()
    })

    expect(mockSignInWithRedirect).toHaveBeenCalledWith({ provider: 'Google' })
  })

  it('signInWithCognito opens the hosted page with no provider', async () => {
    noSession()
    const { result } = await renderSettled()

    await act(async () => {
      await result.current.signInWithCognito()
    })

    expect(mockSignInWithRedirect).toHaveBeenCalledWith()
  })

  it('lets a failed sign-in reject so the screen can show the error', async () => {
    noSession()
    const { result } = await renderSettled()
    mockSignInWithRedirect.mockRejectedValue(new Error('user cancelled'))

    await expect(result.current.signInWithGoogle()).rejects.toThrow(
      'user cancelled',
    )
  })

  it('signOut calls Amplify signOut', async () => {
    sessionExists('user-1')
    const { result } = await renderSettled()

    await act(async () => {
      await result.current.signOut()
    })

    expect(mockSignOut).toHaveBeenCalledTimes(1)
  })
})

describe('guest mode', () => {
  it('continueAsGuest switches a signed-out user to guest with no user id', async () => {
    noSession()
    const { result } = await renderSettled()
    expect(result.current.status).toBe('signedOut')

    await act(() => {
      result.current.continueAsGuest()
    })

    expect(result.current.status).toBe('guest')
    expect(result.current.userId).toBeNull()
  })

  it('clears a previous user id when continuing as guest', async () => {
    sessionExists('user-1')
    const { result } = await renderSettled()
    expect(result.current.userId).toBe('user-1')

    await act(() => {
      result.current.continueAsGuest()
    })

    expect(result.current.status).toBe('guest')
    expect(result.current.userId).toBeNull()
  })

  it('does not call Amplify when continuing as guest', async () => {
    noSession()
    const { result } = await renderSettled()

    await act(() => {
      result.current.continueAsGuest()
    })

    expect(mockSignInWithRedirect).not.toHaveBeenCalled()
    expect(mockSignOut).not.toHaveBeenCalled()
    expect(mockGetCurrentUser).toHaveBeenCalledTimes(1) // only the startup check
  })

  it.each(['signedIn', 'signInWithRedirect'])(
    'upgrades a guest to signedIn on the "%s" event',
    async event => {
      noSession()
      const { result } = await renderSettled()
      await act(() => {
        result.current.continueAsGuest()
      })
      expect(result.current.status).toBe('guest')

      sessionExists('user-9')
      await act(async () => {
        emitHubEvent(event)
      })

      await waitFor(() => expect(result.current.status).toBe('signedIn'))
      expect(result.current.userId).toBe('user-9')
    },
  )
})
