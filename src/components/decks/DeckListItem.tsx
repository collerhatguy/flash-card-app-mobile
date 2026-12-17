import { StyleSheet, Text, View } from 'react-native'

import type { Deck } from '@/types/deck'

type Props = {
  deck: Deck
}

export function DeckListItem({ deck }: Props) {
  const count = deck.cards.length

  return (
    <View style={styles.container}>
      <Text style={styles.name}>{deck.name}</Text>
      {deck.description ? (
        <Text style={styles.description}>{deck.description}</Text>
      ) : null}
      <Text style={styles.count}>
        {count === 1 ? '1 card' : `${count} cards`}
      </Text>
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
})
