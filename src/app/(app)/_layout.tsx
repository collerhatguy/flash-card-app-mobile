import { Stack } from 'expo-router'

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Decks' }} />
      <Stack.Screen
        name="new-deck"
        options={{ title: 'New deck', presentation: 'modal' }}
      />
      <Stack.Screen
        name="new-card"
        options={{ title: 'New card', presentation: 'modal' }}
      />
    </Stack>
  )
}
