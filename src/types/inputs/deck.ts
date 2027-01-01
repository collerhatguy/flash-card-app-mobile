import type { CardInput } from './card'

export type CreateDeckInput = {
  name: string
  description?: string
  cards?: CardInput[]
}

export type UpdateDeckInput = {
  id: string
  name?: string
  description?: string
  /** Replaces the deck's whole card list. */
  cards?: CardInput[]
}
