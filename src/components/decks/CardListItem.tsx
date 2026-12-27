import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import { Dialog } from '@/components/ui/Dialog'
import { useAsync } from '@/hooks/useAsync'
import type { Card } from '@/types/deck'

type Props = {
  deckId: string
  card: Card
  onEdit: () => void
}

export function CardListItem({ deckId, card, onEdit }: Props) {
  const { deleteCard } = useDeck()
  const deleteAsync = useAsync(deleteCard)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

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
          style={styles.action}
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Edit card ${card.front}`}
          hitSlop={8}
          testID="card-edit-button"
        >
          <Text style={styles.editText}>Edit</Text>
        </Pressable>

        <Pressable
          style={styles.action}
          onPress={() => setConfirmingDelete(true)}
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

      <Dialog
        visible={confirmingDelete}
        title="Delete card?"
        message={`"${card.front}" will be deleted. This can't be undone.`}
        onRequestClose={() => setConfirmingDelete(false)}
        testID="card-delete-dialog"
        actions={[
          {
            label: 'Cancel',
            style: 'cancel',
            onPress: () => setConfirmingDelete(false),
            testID: 'card-delete-cancel',
          },
          {
            label: 'Delete',
            style: 'destructive',
            onPress: () => {
              setConfirmingDelete(false)
              deleteAsync.run(deckId, card.id)
            },
            testID: 'card-delete-confirm',
          },
        ]}
      />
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
  action: { paddingVertical: 4, paddingHorizontal: 8 },
  editText: { color: '#007aff', fontWeight: '600' },
  deleteText: { color: 'crimson', fontWeight: '600' },
  error: { color: 'crimson', fontSize: 13 },
})
