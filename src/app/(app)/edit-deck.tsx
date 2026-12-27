import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, Text } from 'react-native'

import { EditDeckForm } from '@/components/forms/EditDeckForm'
import { useDeck } from '@/components/providers/DeckProvider'
import { layoutStyles, textStyles } from '@/constants/styles'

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
    return (
      <Text style={textStyles.screenError}>No deck was chosen to edit.</Text>
    )
  }

  // Until the effect runs, the selection may still be a deck opened earlier.
  const isThisDeck = selectedDeckId === deckId
  if (isThisDeck && selectedDeckError) {
    return (
      <Text style={textStyles.screenError} testID="edit-deck-load-error">
        {selectedDeckError}
      </Text>
    )
  }
  if (!isThisDeck || !selectedDeck) {
    return <ActivityIndicator style={layoutStyles.loading} />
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
