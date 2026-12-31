export type CreateCardInput = CardInput & {
  deckId: string
}
export type CardInput = {
  id?: string
  front: string
  back: string
  /** Defaults to false. */
  lastGuessCorrect?: boolean
}

export type UpdateCardInput = {
  front?: string
  back?: string
  lastGuessCorrect?: boolean
}

export type CreateDeckInput = {
  name: string
  description?: string
  cards?: CardInput[]
}

export type UpdateDeckInput = {
  name?: string
  description?: string
  /** Replaces the deck's whole card list. */
  cards?: CardInput[]
}
