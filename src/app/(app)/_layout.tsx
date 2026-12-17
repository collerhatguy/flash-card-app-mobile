import { Stack } from 'expo-router'

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Decks' }} />
      <Stack.Screen
        name="new-deck"
        options={{ title: 'New deck', presentation: 'modal' }}
      />
    </Stack>
  )
}
