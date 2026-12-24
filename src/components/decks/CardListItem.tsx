import { StyleSheet, Text, View } from 'react-native'

import type { Card } from '@/types/deck'

type Props = {
  card: Card
}

export function CardListItem({ card }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.front} testID="card-front">
        {card.front}
      </Text>
      <Text style={styles.back} testID="card-back">
        {card.back}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ddd',
    gap: 2,
  },
  front: { fontSize: 15, fontWeight: '500' },
  back: { color: '#555' },
})
