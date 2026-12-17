import { render, screen } from '@testing-library/react-native'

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

const card = (n: number) => ({ id: `c${n}`, front: `f${n}`, back: `b${n}` })

describe('DeckListItem', () => {
  it('shows the name and description', async () => {
    await render(<DeckListItem deck={makeDeck()} />)

    expect(screen.getByText('Spanish')).toBeOnTheScreen()
    expect(screen.getByText('Verbs')).toBeOnTheScreen()
  })

  it('leaves out an empty description', async () => {
    await render(<DeckListItem deck={makeDeck({ description: '' })} />)

    expect(screen.queryByText('Verbs')).not.toBeOnTheScreen()
  })

  it.each([
    [0, '0 cards'],
    [1, '1 card'],
    [2, '2 cards'],
  ])('shows %i cards as "%s"', async (count, label) => {
    const cards = Array.from({ length: count }, (_, i) => card(i))
    await render(<DeckListItem deck={makeDeck({ cards })} />)

    expect(screen.getByText(label)).toBeOnTheScreen()
  })
})
