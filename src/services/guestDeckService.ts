import {
  createAsyncStorage,
  type AsyncStorage,
} from '@react-native-async-storage/async-storage'

import type { Card, Deck } from '@/types/deck'
import type { DeckService } from '@/types/deckService'
import type {
  CardInput,
  CreateCardInput,
  CreateDeckInput,
  UpdateCardInput,
  UpdateDeckInput,
} from '@/types/inputs/deck'
import type { Result } from '@/types/result'
import { NEW_CARD_STATS } from '@/utils/cardStats'
import { generateId } from '@/utils/generateId'
import { fail, failFromError, ok } from '@/utils/result'

const GUEST_DECKS_DATABASE = 'guest-decks'

const KEY_PREFIX = 'deck:'
const deckKey = (id: string) => `${KEY_PREFIX}${id}`

const NAME_REQUIRED = 'Deck name is required'
const SIDES_REQUIRED = 'A card needs both a front and a back'
const notFound = (id: string) => `Deck not found: ${id}`

function toCard(input: CardInput): Card {
  return {
    id: input.id ?? generateId(),
    front: input.front,
    back: input.back,
    bilateral: input.bilateral ?? false,
    lastGuessCorrect: input.lastGuessCorrect ?? NEW_CARD_STATS.lastGuessCorrect,
    correctCount: input.correctCount ?? NEW_CARD_STATS.correctCount,
    incorrectCount: input.incorrectCount ?? NEW_CARD_STATS.incorrectCount,
  }
}

/** Reads a stored deck. Cards saved by older versions lack some fields. */
function parseDeck(value: string): Deck {
  const deck = JSON.parse(value) as Omit<Deck, 'cards'> & { cards: CardInput[] }
  return { ...deck, cards: deck.cards.map(toCard) }
}

/**
 * Stores a guest's decks on the device with AsyncStorage, one key per deck,
 * so one deck can be written without rewriting all the others.
 */
export class GuestDeckService implements DeckService {
  constructor(
    private readonly storage: AsyncStorage = createAsyncStorage(
      GUEST_DECKS_DATABASE,
    ),
  ) {}

  async listDecks(): Promise<Result<Deck[]>> {
    try {
      const keys = (await this.storage.getAllKeys()).filter(key =>
        key.startsWith(KEY_PREFIX),
      )
      if (keys.length === 0) return ok([])

      const values = await this.storage.getMany(keys)
      const decks = Object.values(values)
        .filter((value): value is string => value !== null)
        .map(parseDeck)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      return ok(decks)
    } catch (error) {
      return failFromError(error, 'Could not load decks')
    }
  }

  async getDeck(id: string): Promise<Result<Deck>> {
    try {
      const deck = await this.read(id)
      return deck ? ok(deck) : fail(notFound(id))
    } catch (error) {
      return failFromError(error, 'Could not load the deck')
    }
  }

  async createDeck(input: CreateDeckInput): Promise<Result<Deck>> {
    const name = input.name.trim()
    if (!name) return fail(NAME_REQUIRED)

    const now = new Date().toISOString()
    const deck: Deck = {
      id: generateId(),
      name,
      description: input.description?.trim() ?? '',
      cards: (input.cards ?? []).map(toCard),
      createdAt: now,
      updatedAt: now,
    }
    try {
      await this.save(deck)
      return ok(deck)
    } catch (error) {
      return failFromError(error, 'Could not save the deck')
    }
  }

  async updateDeck(id: string, input: UpdateDeckInput): Promise<Result<Deck>> {
    const name = input.name?.trim()
    if (name === '') return fail(NAME_REQUIRED)

    try {
      const existing = await this.read(id)
      if (!existing) return fail(notFound(id))

      const updated: Deck = {
        ...existing,
        name: name ?? existing.name,
        description: input.description?.trim() ?? existing.description,
        cards: input.cards?.map(toCard) ?? existing.cards,
        updatedAt: new Date().toISOString(),
      }
      await this.save(updated)
      return ok(updated)
    } catch (error) {
      return failFromError(error, 'Could not save the deck')
    }
  }

  async addCard(input: CreateCardInput): Promise<Result<Card>> {
    const front = input.front.trim()
    const back = input.back.trim()
    if (!front || !back) return fail(SIDES_REQUIRED)

    try {
      const deck = await this.read(input.deckId)
      if (!deck) return fail(notFound(input.deckId))

      const card = toCard({ ...input, id: undefined, front, back })
      await this.save({
        ...deck,
        cards: [...deck.cards, card],
        updatedAt: new Date().toISOString(),
      })
      return ok(card)
    } catch (error) {
      return failFromError(error, 'Could not save the card')
    }
  }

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

  /** Replaces one saved card with what `change` makes of it. */
  private async changeCard(
    deckId: string,
    cardId: string,
    change: (card: Card) => Card,
  ): Promise<Result<Card>> {
    try {
      const deck = await this.read(deckId)
      if (!deck) return fail(notFound(deckId))
      const existing = deck.cards.find(card => card.id === cardId)
      if (!existing) return fail(`Card not found: ${cardId}`)

      const card = change(existing)
      await this.save({
        ...deck,
        cards: deck.cards.map(c => (c.id === cardId ? card : c)),
        updatedAt: new Date().toISOString(),
      })
      return ok(card)
    } catch (error) {
      return failFromError(error, 'Could not save the card')
    }
  }

  async deleteCard(deckId: string, cardId: string): Promise<Result> {
    try {
      const deck = await this.read(deckId)
      if (!deck) return fail(notFound(deckId))

      const cards = deck.cards.filter(card => card.id !== cardId)
      if (cards.length !== deck.cards.length) {
        await this.save({ ...deck, cards, updatedAt: new Date().toISOString() })
      }
      return ok()
    } catch (error) {
      return failFromError(error, 'Could not delete the card')
    }
  }

  async deleteDeck(id: string): Promise<Result> {
    try {
      await this.storage.removeItem(deckKey(id))
      return ok()
    } catch (error) {
      return failFromError(error, 'Could not delete the deck')
    }
  }

  private async read(id: string): Promise<Deck | null> {
    const value = await this.storage.getItem(deckKey(id))
    return value === null ? null : parseDeck(value)
  }

  private save(deck: Deck): Promise<void> {
    return this.storage.setItem(deckKey(deck.id), JSON.stringify(deck))
  }
}

export const guestDeckService = new GuestDeckService()
