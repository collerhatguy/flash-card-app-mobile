import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { useAuth } from '@/components/providers/AuthProvider'
import { backendDeckService } from '@/services/backendDeckService'
import { guestDeckService } from '@/services/guestDeckService'
import type { Card, Deck } from '@/types/deck'
import type { CardInput, CreateDeckInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'
import { fail, ok } from '@/utils/result'

type DeckState = {
  /** Every deck, most recently updated first. Undefined until first loaded. */
  decks?: Deck[]
  /** Why the deck list last failed to load. */
  decksError?: string
  /** The id passed to the last `selectDeck`. */
  selectedDeckId?: string
  /** The selected deck, once it has loaded. */
  selectedDeck?: Deck
  /** True while the selected deck is being fetched. */
  isLoadingSelectedDeck: boolean
  /** Why the selected deck failed to load. */
  selectedDeckError?: string
}

type DeckAction =
  | { type: 'reset' }
  | { type: 'decksLoaded'; decks: Deck[] }
  | { type: 'decksFailed'; message: string }
  | { type: 'deckSaved'; deck: Deck }
  | { type: 'deckSelected'; id: string | undefined }
  | { type: 'selectedDeckFailed'; id: string; message: string }
  | { type: 'cardAdded'; deckId: string; card: Card }

const initialState: DeckState = { isLoadingSelectedDeck: false }

/** Puts `deck` first in the list, replacing an older copy of it. */
function upsertDeck(decks: Deck[] | undefined, deck: Deck) {
  return decks && [deck, ...decks.filter(d => d.id !== deck.id)]
}

function deckReducer(state: DeckState, action: DeckAction): DeckState {
  switch (action.type) {
    case 'reset':
      return initialState

    case 'decksLoaded': {
      const selected = action.decks.find(d => d.id === state.selectedDeckId)
      return {
        ...state,
        decks: action.decks,
        decksError: undefined,
        selectedDeck: selected ?? state.selectedDeck,
      }
    }

    case 'decksFailed':
      return { ...state, decksError: action.message }

    // A deck was created, fetched or changed: cache it, and show it if selected.
    case 'deckSaved': {
      const isSelected = action.deck.id === state.selectedDeckId
      return {
        ...state,
        decks: upsertDeck(state.decks, action.deck),
        ...(isSelected && {
          selectedDeck: action.deck,
          isLoadingSelectedDeck: false,
          selectedDeckError: undefined,
        }),
      }
    }

    case 'deckSelected': {
      if (action.id === state.selectedDeckId) return state
      const cached = state.decks?.find(d => d.id === action.id)
      return {
        ...state,
        selectedDeckId: action.id,
        selectedDeck: cached,
        isLoadingSelectedDeck: action.id !== undefined && !cached,
        selectedDeckError: undefined,
      }
    }

    case 'selectedDeckFailed':
      // Ignore the answer if another deck was selected meanwhile.
      if (action.id !== state.selectedDeckId) return state
      return {
        ...state,
        isLoadingSelectedDeck: false,
        selectedDeckError: action.message,
      }

    case 'cardAdded': {
      const withCard = (deck: Deck): Deck => ({
        ...deck,
        cards: [...deck.cards, action.card],
        updatedAt: new Date().toISOString(),
      })
      const cached = state.decks?.find(d => d.id === action.deckId)
      const selected = state.selectedDeck
      return {
        ...state,
        decks: cached ? upsertDeck(state.decks, withCard(cached)) : state.decks,
        selectedDeck:
          selected?.id === action.deckId ? withCard(selected) : selected,
      }
    }
  }
}

type DeckContextValue = DeckState & {
  /** Loads the deck list from the service into the cache. */
  refreshDecks: () => Promise<Result<Deck[]>>
  /** Creates a deck and adds it to the cache. */
  createDeck: (input: CreateDeckInput) => Promise<Result<Deck>>
  /** Makes a deck the current one, using the cached copy when there is one. */
  selectDeck: (id: string | undefined) => void
  /** Adds a card to the selected deck and updates the cache. */
  addCard: (input: CardInput) => Promise<Result<Card>>
}

const DeckContext = createContext<DeckContextValue | null>(null)

/**
 * Caches the current user's decks and the selected deck, and is the way
 * components reach the deck service: signed-in users' decks go through the
 * backend API, everyone else's are saved on the device. The cache starts over
 * when that changes.
 */
export function DeckProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth()

  const [state, dispatch] = useReducer(deckReducer, initialState)
  // FIXME: this causes "Too many re-renders". The React Compiler (on in
  // app.json) replaces this useMemo with its own memoization and hoists the
  // dispatch out of it, so `dispatch({ type: 'reset' })` runs unconditionally
  // on every render. A dispatch during render always makes React render again
  // (even though 'reset' returns the same state), which dispatches again...
  // until React gives up after 25 passes. Jest doesn't run the compiler, so the
  // tests pass. Even without the compiler, useMemo must not have side effects:
  // React may re-run it whenever it likes (and twice in Strict Mode).
  // Resetting must be conditional on the service actually changing, e.g. the
  // previous `const [prevService, setPrevService] = useState(service)` +
  // `if (service !== prevService) { ... }` pattern.
  const deckService =
    status === 'signedIn' ? backendDeckService : guestDeckService

  // Read inside callbacks without making them change on every update.
  const stateRef = useRef(state)
  const deckServiceRef = useRef(deckService)
  useLayoutEffect(() => {
    stateRef.current = state
    deckServiceRef.current = deckService
  })
  const [prevService, setPrevService] = useState(deckService)
  if (deckService !== prevService) {
    setPrevService(deckService)
    dispatch({ type: 'reset' })
  }

  // Only the latest list request may update state.
  const latestListCall = useRef(0)

  const refreshDecks = useCallback(async () => {
    const call = ++latestListCall.current
    const result = await deckService.listDecks()
    const anotherCallStarted = call !== latestListCall.current
    const serviceChanged = deckServiceRef.current !== deckService
    if (!anotherCallStarted && !serviceChanged) {
      dispatch(
        result.success
          ? { type: 'decksLoaded', decks: result.payload }
          : { type: 'decksFailed', message: result.message },
      )
    }
    return result
  }, [deckService])

  const createDeck = useCallback(
    async (input: CreateDeckInput) => {
      const result = await deckService.createDeck(input)
      if (result.success && deckServiceRef.current === deckService) {
        dispatch({ type: 'deckSaved', deck: result.payload })
      }
      return result
    },
    [deckService],
  )

  const selectDeck = useCallback(
    async (id: string | undefined) => {
      const { selectedDeckId, decks } = stateRef.current
      if (id === selectedDeckId) return
      dispatch({ type: 'deckSelected', id })
      if (!id || decks?.some(d => d.id === id)) return

      const result = await deckService.getDeck(id)
      if (deckServiceRef.current !== deckService) return
      dispatch(
        result.success
          ? { type: 'deckSaved', deck: result.payload }
          : { type: 'selectedDeckFailed', id, message: result.message },
      )
    },
    [deckService],
  )

  const addCard = useCallback(
    async (input: CardInput): Promise<Result<Card>> => {
      const deckId = stateRef.current.selectedDeckId
      if (!deckId) return fail('No deck is selected')

      const result = await deckService.addCard({ ...input, deckId })
      if (!result.success) return result
      if (deckServiceRef.current === deckService) {
        dispatch({ type: 'cardAdded', deckId, card: result.payload })
      }
      return ok(result.payload)
    },
    [deckService],
  )

  const value = useMemo<DeckContextValue>(
    () => ({ ...state, refreshDecks, createDeck, selectDeck, addCard }),
    [state, refreshDecks, createDeck, selectDeck, addCard],
  )

  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>
}

/** The current user's decks and the selected deck. Use inside `<DeckProvider>`. */
export function useDeck() {
  const ctx = useContext(DeckContext)
  if (!ctx) throw new Error('useDeck must be used inside <DeckProvider>')
  return ctx
}
