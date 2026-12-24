import { useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { StyleSheet, Text } from 'react-native'

import { CreateCardForm } from '@/components/forms/CreateCardForm'
import { useDeck } from '@/components/providers/DeckProvider'

export default function NewCardScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>()
  const { selectDeck } = useDeck()

  useEffect(() => {
    selectDeck(deckId)
  }, [deckId, selectDeck])

  if (!deckId) {
    return <Text style={styles.error}>No deck was chosen for this card.</Text>
  }

  return <CreateCardForm />
}

const styles = StyleSheet.create({
  error: { color: 'crimson', padding: 24 },
})
