import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, Text } from 'react-native'

import { PracticeSession } from '@/components/practice/PracticeSession'
import { useDeck } from '@/components/providers/DeckProvider'
import { layoutStyles, textStyles } from '@/constants/styles'

export default function PracticeScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>()
  const {
    selectedDeckId,
    selectedDeck,
    selectedDeckError,
    selectDeck,
    recordAnswer,
  } = useDeck()

  useEffect(() => {
    selectDeck(deckId)
  }, [deckId, selectDeck])

  if (!deckId) {
    return (
      <Text style={textStyles.screenError}>
        No deck was chosen to practice.
      </Text>
    )
  }

  // Until the effect runs, the selection may still be a deck opened earlier.
  const isThisDeck = selectedDeckId === deckId
  if (isThisDeck && selectedDeckError) {
    return (
      <Text style={textStyles.screenError} testID="practice-load-error">
        {selectedDeckError}
      </Text>
    )
  }
  if (!isThisDeck || !selectedDeck) {
    return <ActivityIndicator style={layoutStyles.loading} />
  }

  return (
    <PracticeSession
      key={selectedDeck.id}
      cards={selectedDeck.cards}
      onAnswer={(card, answer) =>
        recordAnswer({
          deckId: selectedDeck.id,
          cardId: card.id,
          correct: answer === 'success',
        })
      }
      onDone={() => router.back()}
    />
  )
}
