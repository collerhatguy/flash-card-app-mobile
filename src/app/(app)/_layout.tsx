import { Stack } from 'expo-router'

import { DeckProvider } from '@/components/providers/DeckProvider'

export default function AppLayout() {
  return (
    <DeckProvider>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Decks' }} />
        <Stack.Screen name="practice" options={{ title: 'Practice' }} />
        <Stack.Screen
          name="new-deck"
          options={{ title: 'New deck', presentation: 'modal' }}
        />
        <Stack.Screen
          name="edit-deck"
          options={{ title: 'Edit deck', presentation: 'modal' }}
        />
        <Stack.Screen
          name="edit-card"
          options={{ title: 'Edit card', presentation: 'modal' }}
        />
        <Stack.Screen
          name="new-card"
          options={{ title: 'New card', presentation: 'modal' }}
        />
      </Stack>
    </DeckProvider>
  )
}
