import { Pressable, StyleSheet, Text, View } from 'react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import { useAsync } from '@/hooks/useAsync'
import type { Card } from '@/types/deck'

type Props = {
  deckId: string
  card: Card
}

export function CardListItem({ deckId, card }: Props) {
  const { deleteCard } = useDeck()
  const deleteAsync = useAsync(deleteCard)

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.sides}>
          <Text style={styles.front} testID="card-front">
            {card.front}
          </Text>
          <Text style={styles.back} testID="card-back">
            {card.back}
          </Text>
        </View>

        <Pressable
          style={styles.delete}
          onPress={() => deleteAsync.run(deckId, card.id)}
          disabled={deleteAsync.isRunning}
          accessibilityRole="button"
          accessibilityLabel={`Delete card ${card.front}`}
          accessibilityState={{ disabled: deleteAsync.isRunning }}
          hitSlop={8}
          testID="card-delete-button"
        >
          <Text style={styles.deleteText}>
            {deleteAsync.isRunning ? 'Deleting…' : 'Delete'}
          </Text>
        </Pressable>
      </View>

      {deleteAsync.error && (
        <Text style={styles.error} testID="card-delete-error">
          {deleteAsync.error}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ddd',
    gap: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sides: { flex: 1, gap: 2 },
  front: { fontSize: 15, fontWeight: '500' },
  back: { color: '#555' },
  delete: { paddingVertical: 4, paddingHorizontal: 8 },
  deleteText: { color: 'crimson', fontWeight: '600' },
  error: { color: 'crimson', fontSize: 13 },
})
