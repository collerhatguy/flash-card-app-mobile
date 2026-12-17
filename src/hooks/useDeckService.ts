import { useAuth } from '@/components/providers/AuthProvider'
import { backendDeckService } from '@/services/backendDeckService'
import { guestDeckService } from '@/services/guestDeckService'
import type { DeckService } from '@/types/deckService'

/**
 * The deck service for the current user: signed-in users' decks go through the
 * backend API, everyone else's are saved on the device.
 */
export function useDeckService(): DeckService {
  const { status } = useAuth()
  return status === 'signedIn' ? backendDeckService : guestDeckService
}
