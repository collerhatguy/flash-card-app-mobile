import { router, useLocalSearchParams } from 'expo-router'
import { StyleSheet, Text } from 'react-native'

import { CreateCardForm } from '@/components/forms/CreateCardForm'
import { useDeckService } from '@/hooks/useDeckService'

export default function NewCardScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>()
  const deckService = useDeckService()

  if (!deckId) {
    return <Text style={styles.error}>No deck was chosen for this card.</Text>
  }

  return (
    <CreateCardForm
      onSubmit={input => deckService.addCard({ ...input, deckId })}
      onCreated={() => router.back()}
    />
  )
}

const styles = StyleSheet.create({
  error: { color: 'crimson', padding: 24 },
})
