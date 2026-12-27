import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import { Dialog } from '@/components/ui/Dialog'
import { useAsync } from '@/hooks/useAsync'
import type { Card, Deck } from '@/types/deck'

import { CardListItem } from './CardListItem'

type Props = {
  deck: Deck
  onAddCard: () => void
  onEdit: () => void
  onEditCard: (card: Card) => void
}

export function DeckListItem({
  deck,
  onAddCard,
  onEdit,
  onEditCard,
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const { deleteDeck } = useDeck()
  const deleteAsync = useAsync(deleteDeck)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const count = deck.cards.length
  const cardCount = count === 1 ? '1 card' : `${count} cards`

  return (
    <View style={styles.container}>
      <Text style={styles.name} testID="deck-name">
        {deck.name}
      </Text>
      {deck.description && (
        <Text style={styles.description} testID="deck-description">
          {deck.description}
        </Text>
      )}
      <Text style={styles.count} testID="deck-card-count">
        {cardCount}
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
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Edit deck ${deck.name}`}
          testID="deck-edit-button"
        >
          <Text style={styles.actionText}>Edit</Text>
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

        <Pressable
          style={[styles.action, styles.deleteAction]}
          onPress={() => setConfirmingDelete(true)}
          disabled={deleteAsync.isRunning}
          accessibilityRole="button"
          accessibilityLabel={`Delete deck ${deck.name}`}
          accessibilityState={{ disabled: deleteAsync.isRunning }}
          testID="deck-delete-button"
        >
          <Text style={styles.deleteText}>
            {deleteAsync.isRunning ? 'Deleting…' : 'Delete deck'}
          </Text>
        </Pressable>
      </View>

      {deleteAsync.error && (
        <Text style={styles.error} testID="deck-delete-error">
          {deleteAsync.error}
        </Text>
      )}

      <Dialog
        visible={confirmingDelete}
        title="Delete deck?"
        message={
          count === 0
            ? `"${deck.name}" will be deleted. This can't be undone.`
            : `"${deck.name}" and its ${cardCount} will be deleted. This can't be undone.`
        }
        onRequestClose={() => setConfirmingDelete(false)}
        testID="deck-delete-dialog"
        actions={[
          {
            label: 'Cancel',
            style: 'cancel',
            onPress: () => setConfirmingDelete(false),
            testID: 'deck-delete-cancel',
          },
          {
            label: 'Delete',
            style: 'destructive',
            onPress: () => {
              setConfirmingDelete(false)
              deleteAsync.run(deck.id)
            },
            testID: 'deck-delete-confirm',
          },
        ]}
      />

      {expanded &&
        (count === 0 ? (
          <Text style={styles.noCards} testID="deck-no-cards">
            No cards yet.
          </Text>
        ) : (
          // Nested inside the home screen's list, so Android needs nestedScrollEnabled.
          <ScrollView style={styles.cards} nestedScrollEnabled>
            {deck.cards.map(card => (
              <CardListItem
                key={card.id}
                deckId={deck.id}
                card={card}
                onEdit={() => onEditCard(card)}
              />
            ))}
          </ScrollView>
        ))}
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
  // Kept apart from the other actions so it is harder to hit by mistake.
  deleteAction: { marginLeft: 'auto' },
  deleteText: { color: 'crimson', fontSize: 15, fontWeight: '600' },
  error: { color: 'crimson', fontSize: 13 },
  cards: { maxHeight: 240, marginTop: 4 },
  noCards: { color: '#666', marginTop: 4 },
})
