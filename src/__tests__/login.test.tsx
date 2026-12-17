import LoginScreen from '@/app/login'
import { useAuth } from '@/components/providers/AuthProvider'
import { fireEvent, render, screen } from '@testing-library/react-native'

jest.mock('@/components/providers/AuthProvider', () => ({
  useAuth: jest.fn(),
}))

const mockUseAuth = jest.mocked(useAuth)

let continueAsGuest: jest.Mock

beforeEach(() => {
  continueAsGuest = jest.fn()
  mockUseAuth.mockReturnValue({
    status: 'signedOut',
    userId: null,
    signInWithGoogle: jest.fn(),
    signInWithCognito: jest.fn(),
    signOut: jest.fn(),
    continueAsGuest,
  })
})

describe('LoginScreen', () => {
  it('renders the app title', async () => {
    await render(<LoginScreen />)

    expect(screen.getByText('Flash Cards')).toBeOnTheScreen()
  })

  it('shows the guest option', async () => {
    await render(<LoginScreen />)

    expect(
      screen.getByRole('button', { name: 'Continue as Guest' }),
    ).toBeOnTheScreen()
  })

  it('continues as guest when the guest button is pressed', async () => {
    await render(<LoginScreen />)

    await fireEvent.press(
      screen.getByRole('button', { name: 'Continue as Guest' }),
    )

    expect(continueAsGuest).toHaveBeenCalledTimes(1)
  })

  it('does not show an error initially', async () => {
    await render(<LoginScreen />)

    expect(screen.queryByText(/failed/i)).not.toBeOnTheScreen()
  })
})
