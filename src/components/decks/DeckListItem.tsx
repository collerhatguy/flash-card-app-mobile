import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import type { Deck } from '@/types/deck'

import { CardListItem } from './CardListItem'

type Props = {
  deck: Deck
  /** Opens the form for adding a card to this deck. */
  onAddCard: () => void
}

export function DeckListItem({ deck, onAddCard }: Props) {
  const [expanded, setExpanded] = useState(false)
  const count = deck.cards.length

  return (
    <View style={styles.container}>
      <Text style={styles.name} testID="deck-name">
        {deck.name}
      </Text>
      {deck.description ? (
        <Text style={styles.description} testID="deck-description">
          {deck.description}
        </Text>
      ) : null}
      <Text style={styles.count} testID="deck-card-count">
        {count === 1 ? '1 card' : `${count} cards`}
      </Text>

      <View style={styles.actions}>
        <Pressable
          style={styles.action}
          onPress={onAddCard}
          accessibilityRole="button"
          accessibilityLabel={`Add card to ${deck.name}`}
          testID="deck-add-card-button"
        >
          <Text style={styles.actionText}>Add card</Text>
        </Pressable>

        <Pressable
          style={styles.action}
          onPress={() => setExpanded(current => !current)}
          accessibilityRole="button"
          accessibilityLabel={`Cards in ${deck.name}`}
          accessibilityState={{ expanded }}
          testID="deck-toggle-cards-button"
        >
          <Text style={styles.actionText}>
            {expanded ? 'Hide cards ▲' : 'Show cards ▼'}
          </Text>
        </Pressable>
      </View>

      {expanded ? (
        count === 0 ? (
          <Text style={styles.noCards} testID="deck-no-cards">
            No cards yet.
          </Text>
        ) : (
          // Nested inside the home screen's list, so Android needs nestedScrollEnabled.
          <ScrollView style={styles.cards} nestedScrollEnabled>
            {deck.cards.map(card => (
              <CardListItem key={card.id} card={card} />
            ))}
          </ScrollView>
        )
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    gap: 4,
  },
  name: { fontSize: 18, fontWeight: '600' },
  description: { color: '#444' },
  count: { color: '#666', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 16, marginTop: 8 },
  action: { paddingVertical: 6 },
  actionText: { color: '#007aff', fontSize: 15, fontWeight: '600' },
  cards: { maxHeight: 240, marginTop: 4 },
  noCards: { color: '#666', marginTop: 4 },
})
