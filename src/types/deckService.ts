import type { Deck } from './deck'
import type { CreateDeckInput, UpdateDeckInput } from './inputs/deck'
import type { Result } from './result'

/**
 * CRUD contract for flash card decks. Guests use the on-device implementation;
 * signed-in users use the API-backed one. No method throws: every outcome,
 * including a storage or network error, comes back as a Result.
 */
export interface DeckService {
  /** All decks, most recently updated first. */
  listDecks(): Promise<Result<Deck[]>>
  /** Fails if the deck does not exist. */
  getDeck(id: string): Promise<Result<Deck>>
  /** Fails if the name is blank. */
  createDeck(input: CreateDeckInput): Promise<Result<Deck>>
  /** Fails if the deck does not exist or the new name is blank. */
  updateDeck(id: string, input: UpdateDeckInput): Promise<Result<Deck>>
  /** Succeeds even if the deck did not exist. */
  deleteDeck(id: string): Promise<Result>
}
