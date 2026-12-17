import {
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from 'expo-router/testing-library'

import AppLayout from '@/app/(app)/_layout'
import HomeScreen from '@/app/(app)/index'
import NewCardScreen from '@/app/(app)/new-card'
import NewDeckScreen from '@/app/(app)/new-deck'
import { useAuth } from '@/components/providers/AuthProvider'
import { guestDeckService } from '@/services/guestDeckService'
import { fail } from '@/utils/result'

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest'),
)
jest.mock('@/components/providers/AuthProvider', () => ({
  useAuth: jest.fn(),
}))

const routes = {
  _layout: AppLayout,
  index: HomeScreen,
  'new-deck': NewDeckScreen,
  'new-card': NewCardScreen,
}

beforeEach(async () => {
  jest.mocked(useAuth).mockReturnValue({
    status: 'guest',
    userId: null,
    signInWithGoogle: jest.fn(),
    signInWithCognito: jest.fn(),
    signOut: jest.fn(),
    continueAsGuest: jest.fn(),
  })

  // The service is a shared singleton over in-memory storage: start empty.
  const result = await guestDeckService.listDecks()
  if (result.success) {
    await Promise.all(
      result.payload.map(d => guestDeckService.deleteDeck(d.id)),
    )
  }
})

describe('HomeScreen', () => {
  it('says there are no decks yet when there are none', async () => {
    await renderRouter(routes)

    expect(
      await screen.findByText('No decks yet. Create one to get started.'),
    ).toBeOnTheScreen()
  })

  it('lists saved decks with their description and card count', async () => {
    await guestDeckService.createDeck({
      name: 'Spanish',
      description: 'Verbs',
      cards: [{ front: 'hablar', back: 'to speak' }],
    })
    await renderRouter(routes)

    expect(await screen.findByText('Spanish')).toBeOnTheScreen()
    expect(screen.getByText('Verbs')).toBeOnTheScreen()
    expect(screen.getByText('1 card')).toBeOnTheScreen()
  })

  it('shows the message when decks cannot be loaded', async () => {
    jest
      .spyOn(guestDeckService, 'listDecks')
      .mockResolvedValue(fail('Storage unavailable'))
    await renderRouter(routes)

    expect(await screen.findByText('Storage unavailable')).toBeOnTheScreen()
  })

  it('shows a newly created deck after returning from the form', async () => {
    await renderRouter(routes)
    await screen.findByText('No decks yet. Create one to get started.')

    await fireEvent.press(screen.getByRole('link', { name: 'New deck' }))
    expect(screen).toHavePathname('/new-deck')

    await fireEvent.changeText(screen.getByLabelText('Deck name'), 'Spanish')
    await fireEvent.press(screen.getByRole('button', { name: 'Create deck' }))

    await waitFor(() => expect(screen).toHavePathname('/'))
    expect(await screen.findByText('Spanish')).toBeOnTheScreen()
    expect(screen.getByText('0 cards')).toBeOnTheScreen()
  })

  it("adds a card to a deck and shows it in the deck's card list", async () => {
    await guestDeckService.createDeck({ name: 'Spanish' })
    await renderRouter(routes)

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Add card to Spanish' }),
    )
    expect(screen).toHavePathname('/new-card')

    await fireEvent.changeText(screen.getByLabelText('Card front'), 'hablar')
    await fireEvent.changeText(screen.getByLabelText('Card back'), 'to speak')
    await fireEvent.press(screen.getByRole('button', { name: 'Add card' }))

    await waitFor(() => expect(screen).toHavePathname('/'))
    expect(await screen.findByText('1 card')).toBeOnTheScreen()

    await fireEvent.press(
      screen.getByRole('button', { name: 'Cards in Spanish' }),
    )
    expect(screen.getByText('hablar')).toBeOnTheScreen()
    expect(screen.getByText('to speak')).toBeOnTheScreen()
  })
})
