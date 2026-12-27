import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, Text } from 'react-native'

import { EditCardForm } from '@/components/forms/EditCardForm'
import { useDeck } from '@/components/providers/DeckProvider'
import { layoutStyles, textStyles } from '@/constants/styles'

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
    return (
      <Text style={textStyles.screenError}>No card was chosen to edit.</Text>
    )
  }

  // Until the effect runs, the selection may still be a deck opened earlier.
  const isThisDeck = selectedDeckId === deckId
  if (isThisDeck && selectedDeckError) {
    return (
      <Text style={textStyles.screenError} testID="edit-card-load-error">
        {selectedDeckError}
      </Text>
    )
  }
  if (!isThisDeck || !selectedDeck) {
    return <ActivityIndicator style={layoutStyles.loading} />
  }

  const card = selectedDeck.cards.find(c => c.id === cardId)
  if (!card) {
    return (
      <Text style={textStyles.screenError} testID="edit-card-load-error">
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
