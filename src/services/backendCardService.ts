import type { CardService } from '@/types/cardService'
import type { Card } from '@/types/deck'
import type { Result } from '@/types/result'
import { fail } from '@/utils/result'

const NOT_AVAILABLE = 'Saving cards to your account is not available yet'

/**
 * Placeholder for changing signed-in users' cards, like BackendDeckService.
 * Until the backend API exists, every call fails with a clear message.
 */
export class BackendCardService implements CardService {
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
}

export const backendCardService = new BackendCardService()
