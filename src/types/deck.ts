/** How a card has gone in practice. */
export type CardStats = {
  /** Whether the last practice answer was right. False until practiced. */
  lastGuessCorrect: boolean
  /** How many times it was answered right. */
  correctCount: number
  /** How many times it was answered wrong. */
  incorrectCount: number
}

export type Card = CardStats & {
  id: string
  front: string
  back: string
  /** Whether practice may show the back first, asking for the front. */
  bilateral: boolean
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
