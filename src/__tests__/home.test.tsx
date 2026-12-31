import { router } from 'expo-router'
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from 'expo-router/testing-library'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import AppLayout from '@/app/(app)/_layout'
import EditCardScreen from '@/app/(app)/edit-card'
import EditDeckScreen from '@/app/(app)/edit-deck'
import HomeScreen from '@/app/(app)/index'
import NewCardScreen from '@/app/(app)/new-card'
import NewDeckScreen from '@/app/(app)/new-deck'
import PracticeScreen from '@/app/(app)/practice'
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
  'edit-deck': EditDeckScreen,
  'edit-card': EditCardScreen,
  practice: PracticeScreen,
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

    expect(await screen.findByTestId('decks-empty')).toHaveTextContent(
      'No decks yet. Create one to get started.',
    )
  })

  it('lists saved decks with their description and card count', async () => {
    await guestDeckService.createDeck({
      name: 'Spanish',
      description: 'Verbs',
      cards: [{ front: 'hablar', back: 'to speak' }],
    })
    await renderRouter(routes)

    expect(await screen.findByTestId('deck-name')).toHaveTextContent('Spanish')
    expect(screen.getByTestId('deck-description')).toHaveTextContent('Verbs')
    expect(screen.getByTestId('deck-card-count')).toHaveTextContent('1 card')
  })

  it('shows the message when decks cannot be loaded', async () => {
    jest
      .spyOn(guestDeckService, 'listDecks')
      .mockResolvedValue(fail('Storage unavailable'))
    await renderRouter(routes)

    expect(await screen.findByTestId('decks-error')).toHaveTextContent(
      'Storage unavailable',
    )
  })

  it('shows a newly created deck after returning from the form', async () => {
    await renderRouter(routes)
    await screen.findByTestId('decks-empty')

    await fireEvent.press(screen.getByTestId('new-deck-button'))
    expect(screen).toHavePathname('/new-deck')

    await fireEvent.changeText(screen.getByTestId('deck-name-input'), 'Spanish')
    await fireEvent.press(screen.getByTestId('deck-submit-button'))

    await waitFor(() => expect(screen).toHavePathname('/'))
    expect(await screen.findByTestId('deck-name')).toHaveTextContent('Spanish')
    expect(screen.getByTestId('deck-card-count')).toHaveTextContent('0 cards')
  })

  it("adds a card to a deck and shows it in the deck's card list", async () => {
    await guestDeckService.createDeck({ name: 'Spanish' })
    await renderRouter(routes)

    await fireEvent.press(await screen.findByTestId('deck-add-card-button'))
    expect(screen).toHavePathname('/new-card')

    await fireEvent.changeText(screen.getByTestId('card-front-input'), 'hablar')
    await fireEvent.changeText(
      screen.getByTestId('card-back-input'),
      'to speak',
    )
    await fireEvent.press(screen.getByTestId('card-submit-button'))

    // The form stays open for the next card and confirms with a toast.
    expect(await screen.findByTestId('card-created-toast')).toHaveTextContent(
      'Card created',
    )
    expect(screen).toHavePathname('/new-card')

    await act(() => router.back())
    await waitFor(() => expect(screen).toHavePathname('/'))
    await waitFor(() =>
      expect(screen.getByTestId('deck-card-count')).toHaveTextContent('1 card'),
    )

    await fireEvent.press(screen.getByTestId('deck-toggle-cards-button'))
    expect(screen.getByTestId('card-front')).toHaveTextContent('hablar')
    expect(screen.getByTestId('card-back')).toHaveTextContent('to speak')
  })

  it('deletes a card from a deck', async () => {
    await guestDeckService.createDeck({
      name: 'Spanish',
      cards: [
        { front: 'hablar', back: 'to speak' },
        { front: 'comer', back: 'to eat' },
      ],
    })
    await renderRouter(routes)

    await fireEvent.press(await screen.findByTestId('deck-toggle-cards-button'))
    await fireEvent.press(screen.getAllByTestId('card-delete-button')[0])
    await fireEvent.press(screen.getByTestId('card-delete-confirm'))

    await waitFor(() =>
      expect(screen.getByTestId('deck-card-count')).toHaveTextContent('1 card'),
    )
    expect(screen.getByTestId('card-front')).toHaveTextContent('comer')

    // The deletion was saved, not just removed from the screen.
    const saved = await guestDeckService.listDecks()
    expect(saved.success && saved.payload[0].cards).toEqual([
      expect.objectContaining({ front: 'comer', back: 'to eat' }),
    ])
  })

  it("edits a deck's name and description", async () => {
    await guestDeckService.createDeck({ name: 'Spanish', description: 'Verbs' })
    await renderRouter(routes)

    await fireEvent.press(await screen.findByTestId('deck-edit-button'))
    expect(screen).toHavePathname('/edit-deck')

    const nameInput = await screen.findByTestId('edit-deck-name-input')
    expect(nameInput).toHaveDisplayValue('Spanish')
    await fireEvent.changeText(nameInput, 'French')
    const descriptionInput = screen.getByTestId('edit-deck-description-input')
    await fireEvent.changeText(descriptionInput, 'Nouns')
    await fireEvent.press(screen.getByTestId('edit-deck-submit-button'))

    await waitFor(() => expect(screen).toHavePathname('/'))
    expect(screen.getByTestId('deck-name')).toHaveTextContent('French')
    expect(screen.getByTestId('deck-description')).toHaveTextContent('Nouns')

    // The change was saved, not just shown.
    const saved = await guestDeckService.listDecks()
    expect(saved.success && saved.payload[0]).toMatchObject({
      name: 'French',
      description: 'Nouns',
    })
  })

  it('edits a card in a deck', async () => {
    await guestDeckService.createDeck({
      name: 'Spanish',
      cards: [
        { front: 'hablar', back: 'to speak' },
        { front: 'comer', back: 'to eat' },
      ],
    })
    await renderRouter(routes)

    await fireEvent.press(await screen.findByTestId('deck-toggle-cards-button'))
    await fireEvent.press(screen.getAllByTestId('card-edit-button')[0])
    expect(screen).toHavePathname('/edit-card')

    const backInput = await screen.findByTestId('edit-card-back-input')
    expect(backInput).toHaveDisplayValue('to speak')
    await fireEvent.changeText(backInput, 'to talk')
    await fireEvent.press(screen.getByTestId('edit-card-submit-button'))

    await waitFor(() => expect(screen).toHavePathname('/'))
    expect(screen.getAllByTestId('card-back')[0]).toHaveTextContent('to talk')

    // The change was saved, not just shown.
    const saved = await guestDeckService.listDecks()
    expect(saved.success && saved.payload[0].cards).toEqual([
      expect.objectContaining({ front: 'hablar', back: 'to talk' }),
      expect.objectContaining({ front: 'comer', back: 'to eat' }),
    ])
  })

  it('practices a deck, front first and then the back', async () => {
    await guestDeckService.createDeck({
      name: 'Spanish',
      cards: [
        { front: 'hablar', back: 'to speak' },
        { front: 'comer', back: 'to eat' },
      ],
    })
    // Swipes need the gesture root that the app's root layout provides.
    await renderRouter(routes, { wrapper: GestureHandlerRootView })

    await fireEvent.press(await screen.findByTestId('deck-practice-button'))
    expect(screen).toHavePathname('/practice')

    const card = await screen.findByTestId('practice-card')
    expect(card).toHaveAccessibleName('hablar')
    await fireEvent.press(card)
    expect(screen.getByTestId('practice-card')).toHaveAccessibleName(
      'to speak',
    )

    await fireEvent.press(screen.getByTestId('practice-success-button'))
    await waitFor(() =>
      expect(screen.getByTestId('practice-card')).toHaveAccessibleName('comer'),
    )
    await fireEvent.press(screen.getByTestId('practice-miss-button'))

    expect(await screen.findByTestId('practice-score')).toHaveTextContent(
      'You got 1 of 2 cards right.',
    )

    // The answers were saved, and put the missed card first next time.
    const decks = await guestDeckService.listDecks()
    expect(decks.success && decks.payload[0].cards).toEqual([
      expect.objectContaining({
        front: 'hablar',
        lastGuessCorrect: true,
        correctCount: 1,
        incorrectCount: 0,
      }),
      expect.objectContaining({
        front: 'comer',
        lastGuessCorrect: false,
        correctCount: 0,
        incorrectCount: 1,
      }),
    ])
    await fireEvent.press(screen.getByTestId('practice-restart-button'))
    await waitFor(() =>
      expect(screen.getByTestId('practice-card')).toHaveAccessibleName('comer'),
    )

    await fireEvent.press(screen.getByTestId('practice-success-button'))
    await waitFor(() =>
      expect(screen.getByTestId('practice-card')).toHaveAccessibleName(
        'hablar',
      ),
    )
    await fireEvent.press(screen.getByTestId('practice-success-button'))
    await screen.findByTestId('practice-score')
    await fireEvent.press(screen.getByTestId('practice-done-button'))
    await waitFor(() => expect(screen).toHavePathname('/'))
  })

  it('deletes a deck', async () => {
    await guestDeckService.createDeck({ name: 'Spanish' })
    await renderRouter(routes)

    await fireEvent.press(await screen.findByTestId('deck-delete-button'))
    await fireEvent.press(screen.getByTestId('deck-delete-confirm'))

    expect(await screen.findByTestId('decks-empty')).toBeOnTheScreen()
    // The deletion was saved, not just removed from the screen.
    expect(await guestDeckService.listDecks()).toEqual({
      success: true,
      payload: [],
    })
  })
})
