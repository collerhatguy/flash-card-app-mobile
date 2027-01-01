import { useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { Text } from 'react-native'

import { CreateCardForm } from '@/components/forms/CreateCardForm'
import { useDeck } from '@/components/providers/DeckProvider'
import { textStyles } from '@/constants/styles'

export default function NewCardScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>()
  const { selectDeck } = useDeck()

  useEffect(() => {
    selectDeck(deckId)
  }, [deckId, selectDeck])

  if (!deckId) {
    return <Text style={textStyles.screenError}>No deck was chosen for this card.</Text>
  }

  return <CreateCardForm />
}
