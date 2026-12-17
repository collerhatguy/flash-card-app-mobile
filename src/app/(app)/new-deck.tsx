import { router } from 'expo-router'

import { CreateDeckForm } from '@/components/forms/CreateDeckForm'
import { useDeckService } from '@/hooks/useDeckService'

export default function NewDeckScreen() {
  const deckService = useDeckService()

  return (
    <CreateDeckForm
      onSubmit={input => deckService.createDeck(input)}
      onCreated={() => router.back()}
    />
  )
}
