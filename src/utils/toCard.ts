import type { Card } from '@/types/deck'
import type { CardInput } from '@/types/inputs/deck'

import { NEW_CARD_STATS } from './cardStats'
import { generateId } from './generateId'

/** A whole card, with defaults for whatever the input leaves out. */
export function toCard(input: CardInput): Card {
  return {
    id: input.id ?? generateId(),
    front: input.front,
    back: input.back,
    bilateral: input.bilateral ?? false,
    lastGuessCorrect: input.lastGuessCorrect ?? NEW_CARD_STATS.lastGuessCorrect,
    correctCount: input.correctCount ?? NEW_CARD_STATS.correctCount,
    incorrectCount: input.incorrectCount ?? NEW_CARD_STATS.incorrectCount,
  }
}
