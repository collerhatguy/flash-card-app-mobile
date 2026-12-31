import type { Card } from '@/types/deck'
import type { DeckService } from '@/types/deckService'
import type { CreateCardInput, UpdateCardInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'
import { fail, ok } from '@/utils/result'
import { toCard } from '@/utils/toCard'
import { guestDeckService } from './guestDeckService'

const SIDES_REQUIRED = 'A card needs both a front and a back'

export class GuestCardService {
  constructor(private readonly deckService: DeckService) {}

  async addCard(input: CreateCardInput): Promise<Result<Card>> {
    const front = input.front.trim()
    const back = input.back.trim()
    if (!front || !back) return fail(SIDES_REQUIRED)

    const deck = await this.deckService.getDeck(input.deckId)
    if (!deck.success) return deck

    const card = toCard({ ...input, id: undefined, front, back })
    const saved = await this.deckService.updateDeck(input.deckId, {
      cards: [...deck.payload.cards, card],
    })
    return saved.success ? ok(card) : saved
  }

  /**
   * Changes a card's sides or settings, leaving it where it is in the deck.
   * Fails if the deck or card does not exist, or a side would be blank.
   */
  async updateCard(
    deckId: string,
    cardId: string,
    input: UpdateCardInput,
  ): Promise<Result<Card>> {
    const front = input.front?.trim()
    const back = input.back?.trim()
    if (front === '' || back === '') return fail(SIDES_REQUIRED)

    return this.changeCard(deckId, cardId, card => ({
      ...card,
      front: front ?? card.front,
      back: back ?? card.back,
      bilateral: input.bilateral ?? card.bilateral,
    }))
  }

  /**
   * Adds a practice answer to a card's stats. Fails if the deck or card does
   * not exist.
   */
  async recordAnswer(
    deckId: string,
    cardId: string,
    correct: boolean,
  ): Promise<Result<Card>> {
    return this.changeCard(deckId, cardId, card => ({
      ...card,
      lastGuessCorrect: correct,
      correctCount: card.correctCount + (correct ? 1 : 0),
      incorrectCount: card.incorrectCount + (correct ? 0 : 1),
    }))
  }

  async deleteCard(deckId: string, cardId: string): Promise<Result> {
    const deck = await this.deckService.getDeck(deckId)
    if (!deck.success) return deck

    const cards = deck.payload.cards.filter(card => card.id !== cardId)
    if (cards.length === deck.payload.cards.length) return ok()

    const saved = await this.deckService.updateDeck(deckId, { cards })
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
    const saved = await this.deckService.updateDeck(deckId, {
      cards: deck.payload.cards.map(c => (c.id === cardId ? card : c)),
    })
    return saved.success ? ok(card) : saved
  }
}

export const guestGuestCardService = new GuestCardService(guestDeckService)
