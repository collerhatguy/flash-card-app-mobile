import type { Card } from './deck'
import type {
  CreateCardInput,
  DeleteCardInput,
  RecordAnswerInput,
  UpdateCardInput,
} from './inputs/card'
import type { Result } from './result'

export interface CardService {
  addCard(input: CreateCardInput): Promise<Result<Card>>
  updateCard(input: UpdateCardInput): Promise<Result<Card>>
  recordAnswer(input: RecordAnswerInput): Promise<Result<Card>>
  deleteCard(input: DeleteCardInput): Promise<Result>
}
