import { Link, router, useFocusEffect } from 'expo-router'
import { useCallback } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { DeckListItem } from '@/components/decks/DeckListItem'
import { useDeck } from '@/components/providers/DeckProvider'

export default function Index() {
  const { decks, decksError: error, refreshDecks } = useDeck()

  // Show the cached decks straight away and refresh them whenever the screen
  // comes back into view.
  useFocusEffect(
    useCallback(() => {
      refreshDecks()
    }, [refreshDecks]),
  )

  return (
    <View style={styles.container}>
      <Link href="/new-deck" asChild>
        <Pressable style={styles.button} testID="new-deck-button">
          <Text style={styles.buttonText}>New deck</Text>
        </Pressable>
      </Link>

      {error && (
        <Text style={styles.error} testID="decks-error">
          {error}
        </Text>
      )}

      {!decks && !error ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <FlatList
          data={decks ?? []}
          keyExtractor={deck => deck.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            error ? undefined : (
              <Text style={styles.empty} testID="decks-empty">
                No decks yet. Create one to get started.
              </Text>
            )
          }
          renderItem={({ item }) => (
            <DeckListItem
              deck={item}
              onAddCard={() =>
                router.push({
                  pathname: '/new-card',
                  params: { deckId: item.id },
                })
              }
              onEdit={() =>
                router.push({
                  pathname: '/edit-deck',
                  params: { deckId: item.id },
                })
              }
              onEditCard={card =>
                router.push({
                  pathname: '/edit-card',
                  params: { deckId: item.id, cardId: card.id },
                })
              }
            />
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16 },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: '#007aff',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  loading: { marginTop: 24 },
  list: { gap: 12 },
  empty: { color: '#666', fontSize: 16 },
  error: { color: 'crimson' },
})
