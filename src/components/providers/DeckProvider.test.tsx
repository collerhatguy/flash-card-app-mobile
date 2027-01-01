import { act, renderHook, waitFor } from '@testing-library/react-native'

import { useAuth } from '@/components/providers/AuthProvider'
import { backendDeckService } from '@/services/backendDeckService'
import { backendCardService } from '@/services/backendCardService'
import { guestDeckService } from '@/services/guestDeckService'
import { guestCardService } from '@/services/guestCardService'
import type { Deck } from '@/types/deck'
import type { DeckService } from '@/types/deckService'
import { NEW_CARD_STATS } from '@/utils/cardStats'
import { fail, ok } from '@/utils/result'

import { DeckProvider, useDeck } from './DeckProvider'

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest'),
)
jest.mock('@/components/providers/AuthProvider', () => ({
  useAuth: jest.fn(),
}))

function withStatus(status: ReturnType<typeof useAuth>['status']) {
  jest.mocked(useAuth).mockReturnValue({
    status,
    userId: status === 'signedIn' ? 'user-1' : null,
    signInWithGoogle: jest.fn(),
    signInWithCognito: jest.fn(),
    signOut: jest.fn(),
    continueAsGuest: jest.fn(),
  })
}

function makeDeck(id: string, cards: Deck['cards'] = []): Deck {
  return {
    id,
    name: `Deck ${id}`,
    description: '',
    cards,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

type Stubbed =
  | 'listDecks'
  | 'getDeck'
  | 'createDeck'
  | 'updateDeck'
  | 'addCard'
  | 'updateCard'
  | 'recordAnswer'
  | 'deleteCard'
  | 'deleteDeck'

/**
 * Stubs a deck service, and the card service that goes with it, over `decks`,
 * letting `overrides` replace any method.
 */
function stubService(
  service: DeckService,
  decks: Deck[],
  overrides: Partial<Record<Stubbed, jest.Mock>> = {},
) {
  const cardService =
    service === backendDeckService
      ? backendCardService
      : guestCardService
  return {
    listDecks: jest
      .spyOn(service, 'listDecks')
      .mockImplementation(overrides.listDecks ?? (async () => ok(decks))),
    getDeck: jest.spyOn(service, 'getDeck').mockImplementation(
      overrides.getDeck ??
        (async (id: string) => {
          const deck = decks.find(d => d.id === id)
          return deck ? ok(deck) : fail(`Deck not found: ${id}`)
        }),
    ),
    createDeck: jest
      .spyOn(service, 'createDeck')
      .mockImplementation(overrides.createDeck ?? jest.fn()),
    updateDeck: jest
      .spyOn(service, 'updateDeck')
      .mockImplementation(overrides.updateDeck ?? jest.fn()),
    addCard: jest
      .spyOn(cardService, 'addCard')
      .mockImplementation(overrides.addCard ?? jest.fn()),
    updateCard: jest
      .spyOn(cardService, 'updateCard')
      .mockImplementation(overrides.updateCard ?? jest.fn()),
    recordAnswer: jest
      .spyOn(cardService, 'recordAnswer')
      .mockImplementation(overrides.recordAnswer ?? jest.fn()),
    deleteCard: jest
      .spyOn(cardService, 'deleteCard')
      .mockImplementation(overrides.deleteCard ?? jest.fn()),
    deleteDeck: jest
      .spyOn(service, 'deleteDeck')
      .mockImplementation(overrides.deleteDeck ?? jest.fn()),
  }
}

async function renderProvider() {
  return renderHook(() => useDeck(), { wrapper: DeckProvider })
}

describe('DeckProvider', () => {
  it('uses the backend service for a signed-in user', async () => {
    withStatus('signedIn')
    const backend = stubService(backendDeckService, [])
    const guest = stubService(guestDeckService, [])
    const { result } = await renderProvider()

    await act(() => result.current.refreshDecks())

    expect(backend.listDecks).toHaveBeenCalled()
    expect(guest.listDecks).not.toHaveBeenCalled()
  })

  it('uses the on-device service for a guest', async () => {
    withStatus('guest')
    const backend = stubService(backendDeckService, [])
    const guest = stubService(guestDeckService, [])
    const { result } = await renderProvider()

    await act(() => result.current.refreshDecks())

    expect(guest.listDecks).toHaveBeenCalled()
    expect(backend.listDecks).not.toHaveBeenCalled()
  })

  it('starts over when the user signs in', async () => {
    withStatus('guest')
    stubService(guestDeckService, [makeDeck('a')])
    stubService(backendDeckService, [])
    const { result, rerender } = await renderProvider()
    await act(() => result.current.refreshDecks())
    await act(() => result.current.selectDeck('a'))

    withStatus('signedIn')
    await rerender({})

    expect(result.current.decks).toBeUndefined()
    expect(result.current.selectedDeckId).toBeUndefined()
  })

  it('throws outside a provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    await expect(renderHook(() => useDeck())).rejects.toThrow(
      'useDeck must be used inside <DeckProvider>',
    )
  })
})

describe('deck cache', () => {
  beforeEach(() => withStatus('guest'))

  it('caches the deck list and reports a failed load', async () => {
    const service = stubService(guestDeckService, [makeDeck('a')])
    const { result } = await renderProvider()

    expect(result.current.decks).toBeUndefined()
    await act(() => result.current.refreshDecks())
    expect(result.current.decks).toEqual([makeDeck('a')])

    service.listDecks.mockResolvedValue(fail('Offline'))
    await act(() => result.current.refreshDecks())
    expect(result.current.decksError).toBe('Offline')
    expect(result.current.decks).toEqual([makeDeck('a')])
  })

  it('selects a cached deck without fetching it', async () => {
    const service = stubService(guestDeckService, [makeDeck('a')])
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())

    await act(() => result.current.selectDeck('a'))

    expect(result.current.selectedDeck).toEqual(makeDeck('a'))
    expect(service.getDeck).not.toHaveBeenCalled()
  })

  it('fetches a deck that is not cached', async () => {
    const service = stubService(guestDeckService, [makeDeck('a')])
    const { result } = await renderProvider()

    await act(() => result.current.selectDeck('a'))
    await waitFor(() =>
      expect(result.current.isLoadingSelectedDeck).toBe(false),
    )

    expect(service.getDeck).toHaveBeenCalledWith('a')
    expect(result.current.selectedDeck).toEqual(makeDeck('a'))
  })

  it('reports a deck that cannot be loaded', async () => {
    stubService(guestDeckService, [])
    const { result } = await renderProvider()

    await act(() => result.current.selectDeck('missing'))

    await waitFor(() =>
      expect(result.current.selectedDeckError).toBe('Deck not found: missing'),
    )
    expect(result.current.selectedDeck).toBeUndefined()
  })

  it('adds a card to the selected deck and the cached list', async () => {
    const card = {
      id: 'c1',
      front: 'hablar',
      back: 'to speak',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    const service = stubService(
      guestDeckService,
      [makeDeck('a'), makeDeck('b')],
      {
        addCard: jest.fn().mockResolvedValue(ok(card)),
      },
    )
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())
    await act(() => result.current.selectDeck('b'))

    const added = await act(() =>
      result.current.addCard({ front: 'hablar', back: 'to speak' }),
    )

    expect(added).toEqual(ok(card))
    expect(service.addCard).toHaveBeenCalledWith({
      deckId: 'b',
      front: 'hablar',
      back: 'to speak',
    })
    expect(result.current.selectedDeck?.cards).toEqual([card])
    // The changed deck moves to the top, as the service orders them.
    expect(result.current.decks?.map(d => d.id)).toEqual(['b', 'a'])
    expect(result.current.decks?.[0].cards).toEqual([card])
  })

  it('fails to add a card when no deck is selected', async () => {
    const service = stubService(guestDeckService, [])
    const { result } = await renderProvider()

    const added = await act(() =>
      result.current.addCard({ front: 'hablar', back: 'to speak' }),
    )

    expect(added).toEqual(fail('No deck is selected'))
    expect(service.addCard).not.toHaveBeenCalled()
  })

  it('puts a created deck at the top of the cached list', async () => {
    const created = makeDeck('new')
    stubService(guestDeckService, [makeDeck('a')], {
      createDeck: jest.fn().mockResolvedValue(ok(created)),
    })
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())

    await act(() => result.current.createDeck({ name: 'Deck new' }))

    expect(result.current.decks?.map(d => d.id)).toEqual(['new', 'a'])
  })

  it('updates an edited deck in the cache and the selection', async () => {
    const edited = { ...makeDeck('b'), name: 'Renamed', description: 'New' }
    const service = stubService(
      guestDeckService,
      [makeDeck('a'), makeDeck('b')],
      { updateDeck: jest.fn().mockResolvedValue(ok(edited)) },
    )
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())
    await act(() => result.current.selectDeck('b'))

    const updated = await act(() =>
      result.current.updateDeck({ id: 'b', name: 'Renamed', description: 'New' }),
    )

    expect(updated).toEqual(ok(edited))
    expect(service.updateDeck).toHaveBeenCalledWith({
      id: 'b',
      name: 'Renamed',
      description: 'New',
    })
    expect(result.current.selectedDeck).toEqual(edited)
    // The changed deck moves to the top, as the service orders them.
    expect(result.current.decks).toEqual([edited, makeDeck('a')])
  })

  it('keeps the cache when updating a deck fails', async () => {
    stubService(guestDeckService, [makeDeck('a')], {
      updateDeck: jest.fn().mockResolvedValue(fail('Storage unavailable')),
    })
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())

    const updated = await act(() =>
      result.current.updateDeck({ id: 'a', name: 'Renamed' }),
    )

    expect(updated).toEqual(fail('Storage unavailable'))
    expect(result.current.decks).toEqual([makeDeck('a')])
  })

  it('updates an edited card in the cache and the selection', async () => {
    const first = {
      id: 'c1',
      front: 'hablar',
      back: 'to speak',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    const second = {
      id: 'c2',
      front: 'comer',
      back: 'to eat',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    const edited = { ...first, back: 'to talk' }
    const service = stubService(
      guestDeckService,
      [makeDeck('a'), makeDeck('b', [first, second])],
      { updateCard: jest.fn().mockResolvedValue(ok(edited)) },
    )
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())
    await act(() => result.current.selectDeck('b'))

    const updated = await act(() =>
      result.current.updateCard({ deckId: 'b', cardId: 'c1', back: 'to talk' }),
    )

    expect(updated).toEqual(ok(edited))
    expect(service.updateCard).toHaveBeenCalledWith({
      deckId: 'b',
      cardId: 'c1',
      back: 'to talk',
    })
    // The card stays in its place; the changed deck moves to the top.
    expect(result.current.selectedDeck?.cards).toEqual([edited, second])
    expect(result.current.decks?.map(d => d.id)).toEqual(['b', 'a'])
    expect(result.current.decks?.[0].cards).toEqual([edited, second])
  })

  it('updates the cached card when an answer is recorded', async () => {
    const card = {
      id: 'c1',
      front: 'hablar',
      back: 'to speak',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    const answered = { ...card, lastGuessCorrect: true, correctCount: 1 }
    const service = stubService(guestDeckService, [makeDeck('a', [card])], {
      recordAnswer: jest.fn().mockResolvedValue(ok(answered)),
    })
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())

    await act(() => result.current.recordAnswer({
      deckId: 'a',
      cardId: 'c1',
      correct: true,
    }))

    expect(service.recordAnswer).toHaveBeenCalledWith({
      deckId: 'a',
      cardId: 'c1',
      correct: true,
    })
    expect(result.current.decks?.[0].cards).toEqual([answered])
  })

  it('keeps the cache when updating a card fails', async () => {
    const card = {
      id: 'c1',
      front: 'hablar',
      back: 'to speak',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    stubService(guestDeckService, [makeDeck('a', [card])], {
      updateCard: jest.fn().mockResolvedValue(fail('Storage unavailable')),
    })
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())

    const updated = await act(() =>
      result.current.updateCard({ deckId: 'a', cardId: 'c1', back: 'to talk' }),
    )

    expect(updated).toEqual(fail('Storage unavailable'))
    expect(result.current.decks?.[0].cards).toEqual([card])
  })

  it('deletes a card from a deck in the cache, leaving the deck in place', async () => {
    const first = {
      id: 'c1',
      front: 'hablar',
      back: 'to speak',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    const second = {
      id: 'c2',
      front: 'comer',
      back: 'to eat',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    const service = stubService(
      guestDeckService,
      [makeDeck('a'), makeDeck('b', [first, second])],
      { deleteCard: jest.fn().mockResolvedValue(ok()) },
    )
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())
    await act(() => result.current.selectDeck('b'))

    const deleted = await act(() => result.current.deleteCard({
      deckId: 'b',
      cardId: 'c1',
    }))

    expect(deleted).toEqual(ok())
    expect(service.deleteCard).toHaveBeenCalledWith({
      deckId: 'b',
      cardId: 'c1',
    })
    expect(result.current.decks?.map(d => d.id)).toEqual(['a', 'b'])
    expect(result.current.decks?.[1].cards).toEqual([second])
    expect(result.current.selectedDeck?.cards).toEqual([second])
  })

  it('keeps the cache when deleting a card fails', async () => {
    const card = {
      id: 'c1',
      front: 'hablar',
      back: 'to speak',
      bilateral: false,
      ...NEW_CARD_STATS,
    }
    stubService(guestDeckService, [makeDeck('a', [card])], {
      deleteCard: jest.fn().mockResolvedValue(fail('Storage unavailable')),
    })
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())

    const deleted = await act(() => result.current.deleteCard({
      deckId: 'a',
      cardId: 'c1',
    }))

    expect(deleted).toEqual(fail('Storage unavailable'))
    expect(result.current.decks?.[0].cards).toEqual([card])
  })

  it('removes a deleted deck from the cache', async () => {
    const service = stubService(
      guestDeckService,
      [makeDeck('a'), makeDeck('b')],
      { deleteDeck: jest.fn().mockResolvedValue(ok()) },
    )
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())
    await act(() => result.current.selectDeck('b'))

    const deleted = await act(() => result.current.deleteDeck('a'))

    expect(deleted).toEqual(ok())
    expect(service.deleteDeck).toHaveBeenCalledWith('a')
    expect(result.current.decks?.map(d => d.id)).toEqual(['b'])
    expect(result.current.selectedDeckId).toBe('b')
  })

  it('unselects the selected deck when it is deleted', async () => {
    stubService(guestDeckService, [makeDeck('a')], {
      deleteDeck: jest.fn().mockResolvedValue(ok()),
    })
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())
    await act(() => result.current.selectDeck('a'))

    await act(() => result.current.deleteDeck('a'))

    expect(result.current.decks).toEqual([])
    expect(result.current.selectedDeckId).toBeUndefined()
    expect(result.current.selectedDeck).toBeUndefined()
  })

  it('keeps the cache when deleting a deck fails', async () => {
    stubService(guestDeckService, [makeDeck('a')], {
      deleteDeck: jest.fn().mockResolvedValue(fail('Storage unavailable')),
    })
    const { result } = await renderProvider()
    await act(() => result.current.refreshDecks())

    const deleted = await act(() => result.current.deleteDeck('a'))

    expect(deleted).toEqual(fail('Storage unavailable'))
    expect(result.current.decks?.map(d => d.id)).toEqual(['a'])
  })
})
