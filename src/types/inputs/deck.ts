import type { CardStats } from '../deck'

export type CreateCardInput = CardInput & {
  deckId: string
}
/** Stats left out start as they are for a new card. */
export type CardInput = Partial<CardStats> & {
  id?: string
  front: string
  back: string
  /** Defaults to false. */
  bilateral?: boolean
}

export type UpdateCardInput = {
  front?: string
  back?: string
  bilateral?: boolean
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
