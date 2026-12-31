import type { Card, Deck } from './deck'
import type {
  CreateCardInput,
  CreateDeckInput,
  UpdateCardInput,
  UpdateDeckInput,
} from './inputs/deck'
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
  /** Adds one card to the end of a deck. Fails if the deck does not exist. */
  addCard(input: CreateCardInput): Promise<Result<Card>>
  /**
   * Changes a card's sides or settings, leaving it where it is in the deck. Fails if the
   * deck or card does not exist, or a side would be blank.
   */
  updateCard(
    deckId: string,
    cardId: string,
    input: UpdateCardInput,
  ): Promise<Result<Card>>
  /**
   * Adds a practice answer to a card's stats. Fails if the deck or card does
   * not exist.
   */
  recordAnswer(
    deckId: string,
    cardId: string,
    correct: boolean,
  ): Promise<Result<Card>>
  /**
   * Removes one card from a deck. Fails if the deck does not exist; succeeds
   * if the card was already gone.
   */
  deleteCard(deckId: string, cardId: string): Promise<Result>
  /** Succeeds even if the deck did not exist. */
  deleteDeck(id: string): Promise<Result>
}
