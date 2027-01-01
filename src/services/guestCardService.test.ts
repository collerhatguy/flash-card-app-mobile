import { createAsyncStorage } from '@react-native-async-storage/async-storage/jest'

import type { Result } from '@/types/result'
import { NEW_CARD_STATS } from '@/utils/cardStats'
import { fail } from '@/utils/result'

import { GuestCardService } from './guestCardService'
import { GuestDeckService } from './guestDeckService'

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest'),
)

let dbCount = 0
/** A card service over a real deck service with its own empty storage. */
function makeServices() {
  const deckService = new GuestDeckService(
    createAsyncStorage(`test-cards-${dbCount++}`),
  )
  return { deckService, cardService: new GuestCardService(deckService) }
}

/** The payload of a Result that the test expects to succeed. */
function payloadOf<T>(result: Result<T>): T {
  if (!result.success) throw new Error(`Expected success: ${result.message}`)
  return result.payload
}

describe('GuestCardService', () => {
  it('adds a card to the end of a deck', async () => {
    const { deckService, cardService } = makeServices()
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    const deck = payloadOf(
      await deckService.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )
    jest.setSystemTime(new Date('2026-01-02T00:00:00Z'))

    const card = payloadOf(
      await cardService.addCard({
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
    const saved = payloadOf(await deckService.getDeck(deck.id))
    expect(saved.cards).toEqual([deck.cards[0], card])
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z')
  })

  it('fails to add a card with a blank side', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(await deckService.createDeck({ name: 'Spanish' }))

    expect(
      await cardService.addCard({ deckId: deck.id, front: 'comer', back: ' ' }),
    ).toEqual({
      success: false,
      message: 'A card needs both a front and a back',
    })
    expect(payloadOf(await deckService.getDeck(deck.id)).cards).toEqual([])
  })

  it('fails to add a card to a missing deck', async () => {
    expect(
      await makeServices().cardService.addCard({
        deckId: 'nope',
        front: 'a',
        back: 'b',
      }),
    ).toEqual({ success: false, message: 'Deck not found: nope' })
  })

  it('edits a card in place', async () => {
    const { deckService, cardService } = makeServices()
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    const deck = payloadOf(
      await deckService.createDeck({
        name: 'Spanish',
        cards: [
          { front: 'hablar', back: 'to speak' },
          { front: 'comer', back: 'to eat' },
        ],
      }),
    )
    jest.setSystemTime(new Date('2026-01-02T00:00:00Z'))

    const card = payloadOf(
      await cardService.updateCard({
        deckId: deck.id,
        cardId: deck.cards[0].id,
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
    const saved = payloadOf(await deckService.getDeck(deck.id))
    expect(saved.cards).toEqual([card, deck.cards[1]])
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z')
  })

  it('changes only the given side of a card', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(
      await deckService.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )

    const card = payloadOf(
      await cardService.updateCard({
        deckId: deck.id,
        cardId: deck.cards[0].id,
        back: 'to talk',
      }),
    )

    expect(card).toMatchObject({ front: 'hablar', back: 'to talk' })
  })

  it('keeps the bilateral setting until it is changed', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(await deckService.createDeck({ name: 'Spanish' }))
    const { id } = payloadOf(
      await cardService.addCard({
        deckId: deck.id,
        front: 'hablar',
        back: 'to speak',
        bilateral: true,
      }),
    )

    await cardService.updateCard({
      deckId: deck.id,
      cardId: id,
      back: 'to talk',
    })
    expect(
      payloadOf(await deckService.getDeck(deck.id)).cards[0].bilateral,
    ).toBe(true)

    await cardService.updateCard({
      deckId: deck.id,
      cardId: id,
      bilateral: false,
    })
    expect(
      payloadOf(await deckService.getDeck(deck.id)).cards[0].bilateral,
    ).toBe(false)
  })

  it('counts answers and keeps the stats when the card or deck is edited', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(
      await deckService.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )
    const { id } = deck.cards[0]
    expect(deck.cards[0]).toMatchObject(NEW_CARD_STATS)

    await cardService.recordAnswer({
      deckId: deck.id,
      cardId: id,
      correct: false,
    })
    await cardService.recordAnswer({
      deckId: deck.id,
      cardId: id,
      correct: true,
    })
    await cardService.recordAnswer({
      deckId: deck.id,
      cardId: id,
      correct: true,
    })
    await cardService.updateCard({
      deckId: deck.id,
      cardId: id,
      back: 'to talk',
    })
    const saved = payloadOf(await deckService.getDeck(deck.id))
    const updated = payloadOf(
      await deckService.updateDeck({ id: deck.id, cards: saved.cards }),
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

    const missed = payloadOf(
      await cardService.recordAnswer({
        deckId: deck.id,
        cardId: id,
        correct: false,
      }),
    )
    expect(missed).toMatchObject({
      lastGuessCorrect: false,
      correctCount: 2,
      incorrectCount: 2,
    })
  })

  it('fails to edit a card to a blank side', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(
      await deckService.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )

    expect(
      await cardService.updateCard({
        deckId: deck.id,
        cardId: deck.cards[0].id,
        front: ' ',
      }),
    ).toEqual({
      success: false,
      message: 'A card needs both a front and a back',
    })
    expect(payloadOf(await deckService.getDeck(deck.id))).toEqual(deck)
  })

  it('fails to record an answer for a missing card or deck', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(await deckService.createDeck({ name: 'Spanish' }))

    expect(
      await cardService.recordAnswer({
        deckId: deck.id,
        cardId: 'nope',
        correct: true,
      }),
    ).toEqual({
      success: false,
      message: 'Card not found: nope',
    })
    expect(
      await cardService.recordAnswer({
        deckId: 'nope',
        cardId: 'c1',
        correct: true,
      }),
    ).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it('fails to edit a missing card or a card in a missing deck', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(await deckService.createDeck({ name: 'Spanish' }))

    expect(
      await cardService.updateCard({
        deckId: deck.id,
        cardId: 'nope',
        front: 'a',
      }),
    ).toEqual({
      success: false,
      message: 'Card not found: nope',
    })
    expect(
      await cardService.updateCard({
        deckId: 'nope',
        cardId: 'c1',
        front: 'a',
      }),
    ).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it('deletes a card from a deck', async () => {
    const { deckService, cardService } = makeServices()
    jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') })
    const deck = payloadOf(
      await deckService.createDeck({
        name: 'Spanish',
        cards: [
          { front: 'hablar', back: 'to speak' },
          { front: 'comer', back: 'to eat' },
        ],
      }),
    )
    jest.setSystemTime(new Date('2026-01-02T00:00:00Z'))

    const result = await cardService.deleteCard({
      deckId: deck.id,
      cardId: deck.cards[0].id,
    })
    jest.useRealTimers()

    expect(result).toEqual({ success: true, payload: undefined })
    const saved = payloadOf(await deckService.getDeck(deck.id))
    expect(saved.cards).toEqual([deck.cards[1]])
    expect(saved.updatedAt).toBe('2026-01-02T00:00:00.000Z')
  })

  it('succeeds without changing the deck when the card is already gone', async () => {
    const { deckService, cardService } = makeServices()
    const deck = payloadOf(
      await deckService.createDeck({
        name: 'Spanish',
        cards: [{ front: 'hablar', back: 'to speak' }],
      }),
    )

    expect(
      (
        await cardService.deleteCard({
          deckId: deck.id,
          cardId: 'nope',
        })
      ).success,
    ).toBe(true)
    expect(payloadOf(await deckService.getDeck(deck.id))).toEqual(deck)
  })

  it('fails to delete a card from a missing deck', async () => {
    expect(
      await makeServices().cardService.deleteCard({
        deckId: 'nope',
        cardId: 'c1',
      }),
    ).toEqual({
      success: false,
      message: 'Deck not found: nope',
    })
  })

  it.each(['getDeck', 'updateDeck'] as const)(
    'passes on the failure when %s fails',
    async method => {
      const { deckService, cardService } = makeServices()
      const deck = payloadOf(
        await deckService.createDeck({
          name: 'Spanish',
          cards: [{ front: 'hablar', back: 'to speak' }],
        }),
      )
      const { id } = deck.cards[0]
      const failure = fail('Storage unavailable')
      jest.spyOn(deckService, method).mockResolvedValue(failure)

      expect(
        await cardService.addCard({ deckId: deck.id, front: 'f', back: 'b' }),
      ).toEqual(failure)
      expect(
        await cardService.updateCard({
          deckId: deck.id,
          cardId: id,
          front: 'f',
        }),
      ).toEqual(failure)
      expect(
        await cardService.recordAnswer({
          deckId: deck.id,
          cardId: id,
          correct: true,
        }),
      ).toEqual(failure)
      expect(
        await cardService.deleteCard({
          deckId: deck.id,
          cardId: id,
        }),
      ).toEqual(failure)
    },
  )
})
