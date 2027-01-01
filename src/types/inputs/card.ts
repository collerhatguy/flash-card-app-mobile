import type { CardStats } from '../deck'

/** Stats left out start as they are for a new card. */
export interface CardInput extends Partial<CardStats> {
  id?: string
  front: string
  back: string
  /** Defaults to false. */
  bilateral?: boolean
}

export interface CreateCardInput extends CardInput {
  deckId: string
}

/** Fields left out keep their current value. */
export interface UpdateCardInput {
  deckId: string
  cardId: string
  front?: string
  back?: string
  bilateral?: boolean
}

export interface RecordAnswerInput {
  deckId: string
  cardId: string
  correct: boolean
}

export interface DeleteCardInput {
  deckId: string
  cardId: string
}
