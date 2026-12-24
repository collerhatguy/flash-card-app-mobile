import { router } from 'expo-router'

import { CreateDeckForm } from '@/components/forms/CreateDeckForm'
import { useDeck } from '@/components/providers/DeckProvider'

export default function NewDeckScreen() {
  const { createDeck } = useDeck()

  return <CreateDeckForm onSubmit={createDeck} onCreated={() => router.back()} />
}
