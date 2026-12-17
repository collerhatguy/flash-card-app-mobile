import { fireEvent, render, screen } from '@testing-library/react-native'

import type { Deck } from '@/types/deck'

import { DeckListItem } from './DeckListItem'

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
const toggle = () => screen.getByRole('button', { name: 'Cards in Spanish' })

describe('DeckListItem', () => {
  it('shows the name and description', async () => {
    await render(<DeckListItem deck={makeDeck()} onAddCard={jest.fn()} />)

    expect(screen.getByText('Spanish')).toBeOnTheScreen()
    expect(screen.getByText('Verbs')).toBeOnTheScreen()
  })

  it('leaves out an empty description', async () => {
    await render(
      <DeckListItem deck={makeDeck({ description: '' })} onAddCard={jest.fn()} />,
    )

    expect(screen.queryByText('Verbs')).not.toBeOnTheScreen()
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

    expect(screen.getByText(label)).toBeOnTheScreen()
  })

  it('calls onAddCard when "Add card" is pressed', async () => {
    const onAddCard = jest.fn()
    await render(<DeckListItem deck={makeDeck()} onAddCard={onAddCard} />)

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add card to Spanish' }),
    )

    expect(onAddCard).toHaveBeenCalledTimes(1)
  })

  it('shows and hides the cards', async () => {
    await render(
      <DeckListItem
        deck={makeDeck({ cards: [card(1), card(2)] })}
        onAddCard={jest.fn()}
      />,
    )
    expect(screen.queryByText('front 1')).not.toBeOnTheScreen()
    expect(toggle()).toBeCollapsed()

    await fireEvent.press(toggle())
    expect(screen.getByText('front 1')).toBeOnTheScreen()
    expect(screen.getByText('back 2')).toBeOnTheScreen()
    expect(toggle()).toBeExpanded()

    await fireEvent.press(toggle())
    expect(screen.queryByText('front 1')).not.toBeOnTheScreen()
  })

  it('says there are no cards when an empty deck is opened', async () => {
    await render(<DeckListItem deck={makeDeck()} onAddCard={jest.fn()} />)

    await fireEvent.press(toggle())

    expect(screen.getByText('No cards yet.')).toBeOnTheScreen()
  })
})
