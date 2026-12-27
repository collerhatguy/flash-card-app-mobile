export type CreateCardInput = CardInput & {
  deckId: string
}
export type CardInput = {
  id?: string
  front: string
  back: string
}

export type UpdateCardInput = {
  front?: string
  back?: string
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
