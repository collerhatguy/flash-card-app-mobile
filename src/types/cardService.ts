import type { Card } from './deck'
import type { CreateCardInput, UpdateCardInput } from './inputs/deck'
import type { Result } from './result'

export interface CardService {
  addCard(input: CreateCardInput): Promise<Result<Card>>
  updateCard(
    deckId: string,
    cardId: string,
    input: UpdateCardInput,
  ): Promise<Result<Card>>
  recordAnswer(
    deckId: string,
    cardId: string,
    correct: boolean,
  ): Promise<Result<Card>>
  deleteCard(deckId: string, cardId: string): Promise<Result>
}
