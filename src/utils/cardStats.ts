import type { Card, CardStats } from '@/types/deck'

export const NEW_CARD_STATS: CardStats = Object.freeze({
  lastGuessCorrect: false,
  correctCount: 0,
  incorrectCount: 0,
})

function score({ correctCount, incorrectCount }: CardStats): number {
  return (correctCount + 1) / (correctCount + incorrectCount + 2)
}

export function sortWorstFirst(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => score(a) - score(b))
}
