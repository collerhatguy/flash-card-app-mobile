import { fireEvent, render, screen } from '@testing-library/react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import type { Card, Deck } from '@/types/deck'
import type { CardInput } from '@/types/inputs/card'
import { NEW_CARD_STATS } from '@/utils/cardStats'
import { fail, ok } from '@/utils/result'

import { CreateCardForm } from './CreateCardForm'

jest.mock('@/components/providers/DeckProvider', () => ({
  useDeck: jest.fn(),
}))

const frontInput = () => screen.getByTestId('card-front-input')
const backInput = () => screen.getByTestId('card-back-input')
const addButton = () => screen.getByTestId('card-submit-button')

function makeDeck(cards: Pick<Card, 'front' | 'back'>[] = []): Deck {
  return {
    id: 'deck-1',
    name: 'Spanish',
    description: '',
    cards: cards.map((card, i) => ({
      id: `card-${i}`,
      bilateral: false,
      ...NEW_CARD_STATS,
      ...card,
    })),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

type DeckContext = ReturnType<typeof useDeck>

/**
 * Mocks useDeck with `deck` selected. Unless overridden, addCard saves the card
 * to the deck, as the provider would, so later renders see it.
 */
function mockDeck(
  deck: Deck | undefined,
  overrides: Partial<DeckContext> = {},
) {
  let selectedDeck = deck
  const addCard = jest.fn(async ({ front, back, bilateral = false }: CardInput) => {
    const card: Card = {
      id: `new-${selectedDeck?.cards.length}`,
      front,
      back,
      bilateral,
      ...NEW_CARD_STATS,
    }
    if (selectedDeck) {
      selectedDeck = { ...selectedDeck, cards: [...selectedDeck.cards, card] }
    }
    return ok(card)
  })
  jest.mocked(useDeck).mockImplementation(() => ({
    selectedDeckId: deck?.id,
    selectedDeck,
    isLoadingSelectedDeck: false,
    refreshDecks: jest.fn(),
    createDeck: jest.fn(),
    selectDeck: jest.fn(),
    addCard,
    updateCard: jest.fn(),
    recordAnswer: jest.fn(),
    deleteCard: jest.fn(),
    updateDeck: jest.fn(),
    deleteDeck: jest.fn(),
    ...overrides,
  }))
  return { addCard: overrides.addCard ?? addCard }
}

async function addCard(front: string, back: string) {
  await fireEvent.changeText(frontInput(), front)
  await fireEvent.changeText(backInput(), back)
  await fireEvent.press(addButton())
}

describe('CreateCardForm', () => {
  it('adds the trimmed front and back to the selected deck', async () => {
    const deck = mockDeck(makeDeck())
    await render(<CreateCardForm />)

    await addCard(' hablar ', 'to speak')

    expect(deck.addCard).toHaveBeenCalledWith({
      front: 'hablar',
      back: 'to speak',
      bilateral: false,
    })
  })

  it('adds a bilateral card, then turns the switch off again', async () => {
    const deck = mockDeck(makeDeck())
    await render(<CreateCardForm />)
    const bilateral = () => screen.getByTestId('card-bilateral-switch')

    await fireEvent(bilateral(), 'valueChange', true)
    await addCard('hablar', 'to speak')

    expect(deck.addCard).toHaveBeenCalledWith({
      front: 'hablar',
      back: 'to speak',
      bilateral: true,
    })
    expect(bilateral()).toHaveProp('value', false)
  })

  it('requires both a front and a back', async () => {
    const deck = mockDeck(makeDeck())
    await render(<CreateCardForm />)

    await fireEvent.changeText(frontInput(), 'hablar')
    await fireEvent.press(addButton())

    expect(screen.getByTestId('card-back-error')).toHaveTextContent(
      'A card needs a back',
    )
    expect(screen.queryByTestId('card-front-error')).toBeNull()
    expect(deck.addCard).not.toHaveBeenCalled()
  })

  it('shows the message from a failed add and keeps the input', async () => {
    mockDeck(makeDeck(), {
      addCard: jest.fn().mockResolvedValue(fail('Deck not found: x')),
    })
    await render(<CreateCardForm />)

    await addCard('hablar', 'to speak')

    expect(screen.getByTestId('card-form-error')).toHaveTextContent(
      'Deck not found: x',
    )
    expect(frontInput()).toHaveDisplayValue('hablar')
  })

  it('shows why the selected deck could not be loaded', async () => {
    mockDeck(undefined, { selectedDeckError: 'Deck not found: deck-1' })
    await render(<CreateCardForm />)

    expect(screen.getByTestId('card-form-error')).toHaveTextContent(
      'Deck not found: deck-1',
    )
  })

  it('clears the fields, calls onCreated and shows a toast after adding', async () => {
    const onCreated = jest.fn()
    mockDeck(makeDeck())
    await render(<CreateCardForm onCreated={onCreated} />)

    expect(screen.queryByTestId('card-created-toast')).toBeNull()

    await addCard('hablar', 'to speak')

    expect(onCreated).toHaveBeenCalledTimes(1)
    expect(frontInput()).toHaveDisplayValue('')
    expect(backInput()).toHaveDisplayValue('')
    expect(screen.getByTestId('card-created-toast')).toHaveTextContent(
      'Card created',
    )
  })

  it('refuses a card that matches one already in the deck', async () => {
    const deck = mockDeck(makeDeck([{ front: 'hablar', back: 'to speak' }]))
    await render(<CreateCardForm />)

    await addCard(' Hablar ', 'TO SPEAK')

    expect(screen.getByTestId('card-back-error')).toHaveTextContent(
      'This deck already has a card with this front and back',
    )
    expect(deck.addCard).not.toHaveBeenCalled()
  })

  it('allows a card that shares only its front with an existing one', async () => {
    const deck = mockDeck(makeDeck([{ front: 'hablar', back: 'to speak' }]))
    await render(<CreateCardForm />)

    await addCard('hablar', 'to talk')

    expect(deck.addCard).toHaveBeenCalledTimes(1)
  })

  it('refuses a repeat of a card just added from the form', async () => {
    const deck = mockDeck(makeDeck())
    await render(<CreateCardForm />)

    await addCard('hablar', 'to speak')
    await addCard('hablar', 'to speak')

    expect(deck.addCard).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('card-back-error')).toHaveTextContent(
      'This deck already has a card with this front and back',
    )
  })
})
