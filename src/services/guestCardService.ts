import type { CardService } from '@/types/cardService'
import type { Card } from '@/types/deck'
import type { DeckService } from '@/types/deckService'
import type {
  CreateCardInput,
  DeleteCardInput,
  RecordAnswerInput,
  UpdateCardInput,
} from '@/types/inputs/card'
import type { Result } from '@/types/result'
import { fail, ok } from '@/utils/result'
import { toCard } from '@/utils/toCard'
import { guestDeckService } from './guestDeckService'

const SIDES_REQUIRED = 'A card needs both a front and a back'

export class GuestCardService implements CardService {
  constructor(private readonly deckService: DeckService) {}

  async addCard(input: CreateCardInput): Promise<Result<Card>> {
    const front = input.front.trim()
    const back = input.back.trim()
    if (!front || !back) return fail(SIDES_REQUIRED)

    const deck = await this.deckService.getDeck(input.deckId)
    if (!deck.success) return deck

    const card = toCard({ ...input, id: undefined, front, back })
    const saved = await this.deckService.updateDeck({
      id: input.deckId,
      cards: [...deck.payload.cards, card],
    })
    return saved.success ? ok(card) : saved
  }

  async updateCard(input: UpdateCardInput): Promise<Result<Card>> {
    const front = input.front?.trim()
    const back = input.back?.trim()
    if (front === '' || back === '') return fail(SIDES_REQUIRED)

    return this.changeCard(input.deckId, input.cardId, card => ({
      ...card,
      front: front ?? card.front,
      back: back ?? card.back,
      bilateral: input.bilateral ?? card.bilateral,
    }))
  }

  async recordAnswer({
    deckId,
    cardId,
    correct,
  }: RecordAnswerInput): Promise<Result<Card>> {
    return this.changeCard(deckId, cardId, card => ({
      ...card,
      lastGuessCorrect: correct,
      correctCount: card.correctCount + (correct ? 1 : 0),
      incorrectCount: card.incorrectCount + (correct ? 0 : 1),
    }))
  }

  async deleteCard({ deckId, cardId }: DeleteCardInput): Promise<Result> {
    const deck = await this.deckService.getDeck(deckId)
    if (!deck.success) return deck

    const cards = deck.payload.cards.filter(card => card.id !== cardId)
    if (cards.length === deck.payload.cards.length) return ok()

    const saved = await this.deckService.updateDeck({ id: deckId, cards })
    return saved.success ? ok() : saved
  }

  private async changeCard(
    deckId: string,
    cardId: string,
    change: (card: Card) => Card,
  ): Promise<Result<Card>> {
    const deck = await this.deckService.getDeck(deckId)
    if (!deck.success) return deck
    const existing = deck.payload.cards.find(card => card.id === cardId)
    if (!existing) return fail(`Card not found: ${cardId}`)

    const card = change(existing)
    const saved = await this.deckService.updateDeck({
      id: deckId,
      cards: deck.payload.cards.map(c => (c.id === cardId ? card : c)),
    })
    return saved.success ? ok(card) : saved
  }
}

export const guestCardService = new GuestCardService(guestDeckService)
