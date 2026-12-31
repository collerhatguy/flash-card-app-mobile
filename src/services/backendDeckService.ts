import type { Card, Deck } from '@/types/deck'
import type { DeckService } from '@/types/deckService'
import type { Result } from '@/types/result'
import { fail } from '@/utils/result'

const NOT_AVAILABLE = 'Saving decks to your account is not available yet'

/**
 * Placeholder for signed-in users' decks, which will be stored through the
 * backend API. Until that exists, every call fails with a clear message.
 */
export class BackendDeckService implements DeckService {
  async listDecks(): Promise<Result<Deck[]>> {
    return fail(NOT_AVAILABLE)
  }

  async getDeck(): Promise<Result<Deck>> {
    return fail(NOT_AVAILABLE)
  }

  async createDeck(): Promise<Result<Deck>> {
    return fail(NOT_AVAILABLE)
  }

  async updateDeck(): Promise<Result<Deck>> {
    return fail(NOT_AVAILABLE)
  }

  async addCard(): Promise<Result<Card>> {
    return fail(NOT_AVAILABLE)
  }

  async updateCard(): Promise<Result<Card>> {
    return fail(NOT_AVAILABLE)
  }

  async recordAnswer(): Promise<Result<Card>> {
    return fail(NOT_AVAILABLE)
  }

  async deleteCard(): Promise<Result> {
    return fail(NOT_AVAILABLE)
  }

  async deleteDeck(): Promise<Result> {
    return fail(NOT_AVAILABLE)
  }
}

export const backendDeckService = new BackendDeckService()
