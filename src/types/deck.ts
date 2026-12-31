export type Card = {
  id: string
  front: string
  back: string
  /** Whether the last practice answer was right. False until practiced. */
  lastGuessCorrect: boolean
}

export type Deck = {
  id: string
  name: string
  description: string
  cards: Card[]
  /** ISO 8601 timestamp */
  createdAt: string
  /** ISO 8601 timestamp */
  updatedAt: string
}
