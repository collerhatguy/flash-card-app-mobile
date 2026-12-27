import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, StyleSheet, Text } from 'react-native'

import { EditDeckForm } from '@/components/forms/EditDeckForm'
import { useDeck } from '@/components/providers/DeckProvider'

export default function EditDeckScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>()
  const {
    selectedDeckId,
    selectedDeck,
    selectedDeckError,
    selectDeck,
    updateDeck,
  } = useDeck()

  useEffect(() => {
    selectDeck(deckId)
  }, [deckId, selectDeck])

  if (!deckId) {
    return <Text style={styles.error}>No deck was chosen to edit.</Text>
  }

  // Until the effect runs, the selection may still be a deck opened earlier.
  const isThisDeck = selectedDeckId === deckId
  if (isThisDeck && selectedDeckError) {
    return (
      <Text style={styles.error} testID="edit-deck-load-error">
        {selectedDeckError}
      </Text>
    )
  }
  if (!isThisDeck || !selectedDeck) {
    return <ActivityIndicator style={styles.loading} />
  }

  return (
    <EditDeckForm
      // Keyed so the fields start again from the deck if another is opened.
      key={selectedDeck.id}
      deck={selectedDeck}
      onSubmit={input => updateDeck(selectedDeck.id, input)}
      onSaved={() => router.back()}
    />
  )
}

const styles = StyleSheet.create({
  error: { color: 'crimson', padding: 24 },
  loading: { marginTop: 24 },
})
