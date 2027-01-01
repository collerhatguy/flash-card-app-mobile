import type { Card } from '@/types/deck'

import { NEW_CARD_STATS, sortWorstFirst } from './cardStats'

const card = (
  id: string,
  correctCount: number,
  incorrectCount: number,
): Card => ({
  bilateral: false,
  ...NEW_CARD_STATS,
  id,
  front: id,
  back: id,
  correctCount,
  incorrectCount,
})
const sortedIds = (cards: Card[]) => sortWorstFirst(cards).map(c => c.id)

describe('sortWorstFirst', () => {
  it('puts the lowest scores first, with new cards between bad and good', () => {
    expect(
      sortedIds([
        card('good', 5, 0),
        card('new', 0, 0),
        card('missed once', 0, 1),
        card('always missed', 0, 10),
      ]),
    ).toEqual(['always missed', 'missed once', 'new', 'good'])
  })

  it('goes by the share of wrong answers, not just how many there were', () => {
    expect(
      sortedIds([card('mostly right', 20, 4), card('mostly wrong', 1, 3)]),
    ).toEqual(['mostly wrong', 'mostly right'])
  })

  it('keeps the order of ties and leaves the original list alone', () => {
    const cards = [card('good', 1, 0), card('a', 0, 0), card('b', 1, 1)]

    expect(sortedIds(cards)).toEqual(['a', 'b', 'good'])
    expect(cards.map(c => c.id)).toEqual(['good', 'a', 'b'])
  })
})
