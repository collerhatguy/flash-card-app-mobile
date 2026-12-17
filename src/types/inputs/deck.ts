export type CardInput = {
  /** Omit for a new card; keep it to preserve an existing card. */
  id?: string
  front: string
  back: string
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
