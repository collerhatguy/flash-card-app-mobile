import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, StyleSheet, Text } from 'react-native'

import { EditCardForm } from '@/components/forms/EditCardForm'
import { useDeck } from '@/components/providers/DeckProvider'

export default function EditCardScreen() {
  const { deckId, cardId } = useLocalSearchParams<{
    deckId?: string
    cardId?: string
  }>()
  const {
    selectedDeckId,
    selectedDeck,
    selectedDeckError,
    selectDeck,
    updateCard,
  } = useDeck()

  useEffect(() => {
    selectDeck(deckId)
  }, [deckId, selectDeck])

  if (!deckId || !cardId) {
    return <Text style={styles.error}>No card was chosen to edit.</Text>
  }

  // Until the effect runs, the selection may still be a deck opened earlier.
  const isThisDeck = selectedDeckId === deckId
  if (isThisDeck && selectedDeckError) {
    return (
      <Text style={styles.error} testID="edit-card-load-error">
        {selectedDeckError}
      </Text>
    )
  }
  if (!isThisDeck || !selectedDeck) {
    return <ActivityIndicator style={styles.loading} />
  }

  const card = selectedDeck.cards.find(c => c.id === cardId)
  if (!card) {
    return (
      <Text style={styles.error} testID="edit-card-load-error">
        This card no longer exists.
      </Text>
    )
  }

  return (
    <EditCardForm
      // Keyed so the fields start again from the card if another is opened.
      key={card.id}
      deck={selectedDeck}
      card={card}
      onSubmit={input => updateCard(selectedDeck.id, card.id, input)}
      onSaved={() => router.back()}
    />
  )
}

const styles = StyleSheet.create({
  error: { color: 'crimson', padding: 24 },
  loading: { marginTop: 24 },
})
