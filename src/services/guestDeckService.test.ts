import { createAsyncStorage } from '@react-native-async-storage/async-storage/jest'

import type { Result } from '@/types/result'
import { NEW_CARD_STATS } from '@/utils/cardStats'

import { GuestDeckService } from './guestDeckService'

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest'),
)

let dbCount = 0
function makeStorage() {
  // A fresh in-memory database per test keeps tests independent.
  return createAsyncStorage(`test-decks-${dbCount++}`)
}
function makeService() {
  return new GuestDeckService(makeStorage())
}

/** The payload of a Result that the test expects to succeed. */
function payloadOf<T>(result: Result<T>): T {
  if (!result.success) throw new Error(`Expected success: ${result.message}`)
  return result.payload
}

describe('GuestDeckService', () => {
  it('starts with no decks', async () => {
    expect(await makeService().listDecks()).toEqual({
      success: true,
      payload: [],
    })
  })

  it('creates a deck and reads it back', async () => {
    const service = makeService()
    const deck = payloadOf(
      await service.createDeck({
        name: '  Spanish  ',
        description: 'Verbs',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )

    expect(deck.name).toBe('Spanish')
    expect(deck.cards).toHaveLength(1)
    expect(deck.cards[0].id).toEqual(expect.any(String))
    expect(deck.createdAt).toBe(deck.updatedAt)
    expect(await service.getDeck(deck.id)).toEqual({
      success: true,
      payload: deck,
    })
  })

  it('fails to create a deck with a blank name', async () => {
    expect(await makeService().createDeck({ name: '   ' })).toEqual({
      success: false,
      message: 'Deck name is required',
    })
  })

  it('fails to get a missing deck', async () => {
    expect(await makeService().getDeck('nope')).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it('lists decks most recently updated first', async () => {
    const service = makeService()
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    const first = payloadOf(await service.createDeck({ name: 'First' }))
    jest.setSystemTime(new Date('2026-01-02T00:00:00Z'))
    await service.createDeck({ name: 'Second' })
    jest.setSystemTime(new Date('2026-01-03T00:00:00Z'))
    await service.updateDeck(first.id, { name: 'First, edited' })
    jest.useRealTimers()

    const names = payloadOf(await service.listDecks()).map(d => d.name)
    expect(names).toEqual(['First, edited', 'Second'])
  })

  it('updates only the given fields and keeps existing card ids', async () => {
    const service = makeService()
    const deck = payloadOf(
      await service.createDeck({
        name: 'Math',
        description: 'Basics',
        cards: [{ front: '1+1', back: '2' }],
      }),
    )
    const kept = deck.cards[0]

    const updated = payloadOf(
      await service.updateDeck(deck.id, {
        cards: [kept, { front: '2+2', back: '4' }],
      }),
    )

    expect(updated.name).toBe('Math')
    expect(updated.description).toBe('Basics')
    expect(updated.cards[0]).toEqual(kept)
    expect(updated.cards[1].id).not.toBe(kept.id)
    expect(payloadOf(await service.getDeck(deck.id))).toEqual(updated)
  })

  it('fails to update a missing deck', async () => {
    expect(await makeService().updateDeck('nope', { name: 'x' })).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it('fails to update a deck to a blank name', async () => {
    const service = makeService()
    const deck = payloadOf(await service.createDeck({ name: 'Math' }))

    expect(await service.updateDeck(deck.id, { name: '  ' })).toEqual({
      success: false,
      message: 'Deck name is required',
    })
    expect(payloadOf(await service.getDeck(deck.id)).name).toBe('Math')
  })

  it('adds a card to the end of a deck', async () => {
    const service = makeService()
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    const deck = payloadOf(
      await service.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )
    jest.setSystemTime(new Date('2026-01-02T00:00:00Z'))

    const card = payloadOf(
      await service.addCard({
        deckId: deck.id,
        front: ' comer ',
        back: 'to eat',
      }),
    )
    jest.useRealTimers()

    expect(card).toEqual({
      id: expect.any(String),
      front: 'comer',
      back: 'to eat',
      bilateral: false,
      ...NEW_CARD_STATS,
    })
    const saved = payloadOf(await service.getDeck(deck.id))
    expect(saved.cards).toEqual([deck.cards[0], card])
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z')
  })

  it('fails to add a card with a blank side', async () => {
    const service = makeService()
    const deck = payloadOf(await service.createDeck({ name: 'Spanish' }))

    expect(
      await service.addCard({ deckId: deck.id, front: 'comer', back: ' ' }),
    ).toEqual({
      success: false,
      message: 'A card needs both a front and a back',
    })
    expect(payloadOf(await service.getDeck(deck.id)).cards).toEqual([])
  })

  it('fails to add a card to a missing deck', async () => {
    expect(
      await makeService().addCard({ deckId: 'nope', front: 'a', back: 'b' }),
    ).toEqual({ success: false, message: 'Deck not found: nope' })
  })

  it('edits a card in place', async () => {
    const service = makeService()
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    const deck = payloadOf(
      await service.createDeck({
        name: 'Spanish',
        cards: [
          { front: 'hablar', back: 'to speak' },
          { front: 'comer', back: 'to eat' },
        ],
      }),
    )
    jest.setSystemTime(new Date('2026-01-02T00:00:00Z'))

    const card = payloadOf(
      await service.updateCard(deck.id, deck.cards[0].id, {
        front: ' hablar ',
        back: ' to talk ',
      }),
    )
    jest.useRealTimers()

    expect(card).toEqual({
      id: deck.cards[0].id,
      front: 'hablar',
      back: 'to talk',
      bilateral: false,
      ...NEW_CARD_STATS,
    })
    const saved = payloadOf(await service.getDeck(deck.id))
    expect(saved.cards).toEqual([card, deck.cards[1]])
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z')
  })

  it('changes only the given side of a card', async () => {
    const service = makeService()
    const deck = payloadOf(
      await service.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )

    const card = payloadOf(
      await service.updateCard(deck.id, deck.cards[0].id, { back: 'to talk' }),
    )

    expect(card).toMatchObject({ front: 'hablar', back: 'to talk' })
  })

  it('keeps the bilateral setting until it is changed', async () => {
    const service = makeService()
    const deck = payloadOf(await service.createDeck({ name: 'Spanish' }))
    const { id } = payloadOf(
      await service.addCard({
        deckId: deck.id,
        front: 'hablar',
        back: 'to speak',
        bilateral: true,
      }),
    )

    await service.updateCard(deck.id, id, { back: 'to talk' })
    expect(payloadOf(await service.getDeck(deck.id)).cards[0].bilateral).toBe(
      true,
    )

    await service.updateCard(deck.id, id, { bilateral: false })
    expect(payloadOf(await service.getDeck(deck.id)).cards[0].bilateral).toBe(
      false,
    )
  })

  it('counts answers and keeps the stats when the card or deck is edited', async () => {
    const service = makeService()
    const deck = payloadOf(
      await service.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )
    const { id } = deck.cards[0]
    expect(deck.cards[0]).toMatchObject(NEW_CARD_STATS)

    await service.recordAnswer(deck.id, id, false)
    await service.recordAnswer(deck.id, id, true)
    await service.recordAnswer(deck.id, id, true)
    await service.updateCard(deck.id, id, { back: 'to talk' })
    const saved = payloadOf(await service.getDeck(deck.id))
    const updated = payloadOf(
      await service.updateDeck(deck.id, { cards: saved.cards }),
    )
    expect(updated.cards).toEqual([
      {
        id,
        front: 'hablar',
        back: 'to talk',
        bilateral: false,
        lastGuessCorrect: true,
        correctCount: 2,
        incorrectCount: 1,
      },
    ])

    const missed = payloadOf(await service.recordAnswer(deck.id, id, false))
    expect(missed).toMatchObject({
      lastGuessCorrect: false,
      correctCount: 2,
      incorrectCount: 2,
    })
  })

  it('fills in fields missing from cards saved by older versions', async () => {
    const storage = makeStorage()
    const service = new GuestDeckService(storage)
    const card = { id: 'c1', front: 'hablar', back: 'to speak' }
    await storage.setItem(
      'deck:old',
      JSON.stringify({
        id: 'old',
        name: 'Spanish',
        description: '',
        cards: [card],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }),
    )

    const expected = [{ ...card, bilateral: false, ...NEW_CARD_STATS }]
    expect(payloadOf(await service.getDeck('old')).cards).toEqual(expected)
    expect(payloadOf(await service.listDecks())[0].cards).toEqual(expected)
  })

  it('fails to edit a card to a blank side', async () => {
    const service = makeService()
    const deck = payloadOf(
      await service.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )

    expect(
      await service.updateCard(deck.id, deck.cards[0].id, { front: ' ' }),
    ).toEqual({
      success: false,
      message: 'A card needs both a front and a back',
    })
    expect(payloadOf(await service.getDeck(deck.id))).toEqual(deck)
  })

  it('fails to record an answer for a missing card or deck', async () => {
    const service = makeService()
    const deck = payloadOf(await service.createDeck({ name: 'Spanish' }))

    expect(await service.recordAnswer(deck.id, 'nope', true)).toEqual({
      success: false,
      message: 'Card not found: nope',
    })
    expect(await service.recordAnswer('nope', 'c1', true)).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it('fails to edit a missing card or a card in a missing deck', async () => {
    const service = makeService()
    const deck = payloadOf(await service.createDeck({ name: 'Spanish' }))

    expect(await service.updateCard(deck.id, 'nope', { front: 'a' })).toEqual({
      success: false,
      message: 'Card not found: nope',
    })
    expect(await service.updateCard('nope', 'c1', { front: 'a' })).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it('deletes a card from a deck', async () => {
    const service = makeService()
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    const deck = payloadOf(
      await service.createDeck({
        name: 'Spanish',
        cards: [
          { front: 'hablar', back: 'to speak' },
          { front: 'comer', back: 'to eat' },
        ],
      }),
    )
    jest.setSystemTime(new Date('2026-01-02T00:00:00Z'))

    const result = await service.deleteCard(deck.id, deck.cards[0].id)
    jest.useRealTimers()

    expect(result).toEqual({ success: true, payload: undefined })
    const saved = payloadOf(await service.getDeck(deck.id))
    expect(saved.cards).toEqual([deck.cards[1]])
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z')
  })

  it('succeeds without changing the deck when the card is already gone', async () => {
    const service = makeService()
    const deck = payloadOf(
      await service.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )

    expect((await service.deleteCard(deck.id, 'nope')).success).toBe(true)
    expect(payloadOf(await service.getDeck(deck.id))).toEqual(deck)
  })

  it('fails to delete a card from a missing deck', async () => {
    expect(await makeService().deleteCard('nope', 'c1')).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it('deletes a deck, and deleting a missing deck still succeeds', async () => {
    const service = makeService()
    const deck = payloadOf(await service.createDeck({ name: 'Temp' }))

    expect(await service.deleteDeck(deck.id)).toEqual({
      success: true,
      payload: undefined,
    })
    expect((await service.deleteDeck(deck.id)).success).toBe(true)
    expect((await service.getDeck(deck.id)).success).toBe(false)
    expect(payloadOf(await service.listDecks())).toEqual([])
  })

  describe('when storage fails', () => {
    function makeBrokenService() {
      const storage = makeStorage()
      const broken = () => Promise.reject(new Error('Storage unavailable'))
      jest.spyOn(storage, 'getAllKeys').mockImplementation(broken)
      jest.spyOn(storage, 'getItem').mockImplementation(broken)
      jest.spyOn(storage, 'setItem').mockImplementation(broken)
      jest.spyOn(storage, 'removeItem').mockImplementation(broken)
      return new GuestDeckService(storage)
    }

    const failure = { success: false, message: 'Storage unavailable' }

    it('returns failures instead of throwing', async () => {
      const service = makeBrokenService()

      expect(await service.listDecks()).toEqual(failure)
      expect(await service.getDeck('a')).toEqual(failure)
      expect(await service.createDeck({ name: 'A' })).toEqual(failure)
      expect(await service.updateDeck('a', { name: 'A' })).toEqual(failure)
      expect(
        await service.addCard({ deckId: 'a', front: 'f', back: 'b' }),
      ).toEqual(failure)
      expect(await service.updateCard('a', 'c', { front: 'f' })).toEqual(
        failure,
      )
      expect(await service.recordAnswer('a', 'c', true)).toEqual(failure)
      expect(await service.deleteCard('a', 'c')).toEqual(failure)
      expect(await service.deleteDeck('a')).toEqual(failure)
    })
  })
})
