import { fireEvent, render, screen } from '@testing-library/react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import type { Deck } from '@/types/deck'

import { DeckListItem } from './DeckListItem'

// The expanded card list's items use useDeck to delete cards.
jest.mock('@/components/providers/DeckProvider', () => ({
  useDeck: jest.fn(),
}))

beforeEach(() => {
  jest.mocked(useDeck).mockReturnValue({
    deleteCard: jest.fn(),
  } as unknown as ReturnType<typeof useDeck>)
})

function makeDeck(overrides: Partial<Deck> = {}): Deck {
  return {
    id: 'deck-1',
    name: 'Spanish',
    description: 'Verbs',
    cards: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

const card = (n: number) => ({ id: `c${n}`, front: `front ${n}`, back: `back ${n}` })
const toggle = () => screen.getByTestId('deck-toggle-cards-button')

describe('DeckListItem', () => {
  it('shows the name and description', async () => {
    await render(<DeckListItem deck={makeDeck()} onAddCard={jest.fn()} />)

    expect(screen.getByTestId('deck-name')).toHaveTextContent('Spanish')
    expect(screen.getByTestId('deck-description')).toHaveTextContent('Verbs')
  })

  it('leaves out an empty description', async () => {
    await render(
      <DeckListItem deck={makeDeck({ description: '' })} onAddCard={jest.fn()} />,
    )

    expect(screen.queryByTestId('deck-description')).not.toBeOnTheScreen()
  })

  it.each([
    [0, '0 cards'],
    [1, '1 card'],
    [2, '2 cards'],
  ])('shows %i cards as "%s"', async (count, label) => {
    const cards = Array.from({ length: count }, (_, i) => card(i))
    await render(
      <DeckListItem deck={makeDeck({ cards })} onAddCard={jest.fn()} />,
    )

    expect(screen.getByTestId('deck-card-count')).toHaveTextContent(label)
  })

  it('calls onAddCard when "Add card" is pressed', async () => {
    const onAddCard = jest.fn()
    await render(<DeckListItem deck={makeDeck()} onAddCard={onAddCard} />)

    await fireEvent.press(screen.getByTestId('deck-add-card-button'))

    expect(onAddCard).toHaveBeenCalledTimes(1)
  })

  it('shows and hides the cards', async () => {
    await render(
      <DeckListItem
        deck={makeDeck({ cards: [card(1), card(2)] })}
        onAddCard={jest.fn()}
      />,
    )
    expect(screen.queryByTestId('card-front')).not.toBeOnTheScreen()
    expect(toggle()).toBeCollapsed()

    await fireEvent.press(toggle())
    expect(screen.getAllByTestId('card-front')[0]).toHaveTextContent('front 1')
    expect(screen.getAllByTestId('card-back')[1]).toHaveTextContent('back 2')
    expect(toggle()).toBeExpanded()

    await fireEvent.press(toggle())
    expect(screen.queryByTestId('card-front')).not.toBeOnTheScreen()
  })

  it('says there are no cards when an empty deck is opened', async () => {
    await render(<DeckListItem deck={makeDeck()} onAddCard={jest.fn()} />)

    await fireEvent.press(toggle())

    expect(screen.getByTestId('deck-no-cards')).toHaveTextContent(
      'No cards yet.',
    )
  })
})
