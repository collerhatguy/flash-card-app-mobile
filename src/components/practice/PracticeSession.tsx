import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { buttonStyles, colors } from '@/constants/styles'
import type { Card } from '@/types/deck'

type Props = {
  cards: Card[]
  onDone?: () => void
}

/** Shows a deck's cards one at a time, front first; tapping turns the card over. */
export function PracticeSession({ cards, onDone }: Props) {
  const [index, setIndex] = useState(0)
  const [showingBack, setShowingBack] = useState(false)

  const goTo = (next: number) => {
    setIndex(next)
    setShowingBack(false)
  }

  if (cards.length === 0) {
    return (
      <Text style={styles.message} testID="practice-empty">
        This deck has no cards yet. Add some to practice.
      </Text>
    )
  }

  if (index >= cards.length) {
    const count = cards.length === 1 ? '1 card' : `${cards.length} cards`
    return (
      <View style={styles.finished} testID="practice-finished">
        <Text style={styles.message}>You went through all {count}.</Text>
        <Pressable
          style={buttonStyles.primary}
          onPress={() => goTo(0)}
          accessibilityRole="button"
          testID="practice-restart-button"
        >
          <Text style={buttonStyles.primaryText}>Practice again</Text>
        </Pressable>
        {onDone && (
          <Pressable
            style={styles.navButton}
            onPress={onDone}
            accessibilityRole="button"
            testID="practice-done-button"
          >
            <Text style={buttonStyles.actionText}>Done</Text>
          </Pressable>
        )}
      </View>
    )
  }

  const card = cards[index]
  const isFirst = index === 0
  const isLast = index === cards.length - 1

  return (
    <View style={styles.container}>
      <Text style={styles.progress} testID="practice-progress">
        Card {index + 1} of {cards.length}
      </Text>

      <Pressable
        style={[styles.card, showingBack && styles.cardBack]}
        onPress={() => setShowingBack(current => !current)}
        accessibilityRole="button"
        accessibilityLabel={showingBack ? card.back : card.front}
        accessibilityHint={
          showingBack ? 'Shows the front again' : 'Shows the back'
        }
        testID="practice-card"
      >
        <Text style={styles.side} testID="practice-card-side">
          {showingBack ? 'Back' : 'Front'}
        </Text>
        <Text style={styles.cardText} testID="practice-card-text">
          {showingBack ? card.back : card.front}
        </Text>
        <Text style={styles.hint}>
          {showingBack ? 'Tap to see the front' : 'Tap to see the back'}
        </Text>
      </Pressable>

      <View style={styles.nav}>
        <Pressable
          style={styles.navButton}
          onPress={() => goTo(index - 1)}
          disabled={isFirst}
          accessibilityRole="button"
          accessibilityState={{ disabled: isFirst }}
          testID="practice-previous-button"
        >
          <Text style={[buttonStyles.actionText, isFirst && styles.disabled]}>
            ← Previous
          </Text>
        </Pressable>
        <Pressable
          style={styles.navButton}
          onPress={() => goTo(index + 1)}
          accessibilityRole="button"
          testID="practice-next-button"
        >
          <Text style={buttonStyles.actionText}>
            {isLast ? 'Finish' : 'Next →'}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16 },
  progress: { color: colors.textMuted, textAlign: 'center' },
  card: {
    flex: 1,
    maxHeight: 360,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: 12,
    backgroundColor: 'white',
  },
  cardBack: { backgroundColor: '#f2f7ff', borderColor: colors.primary },
  side: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  cardText: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '500',
    textAlign: 'center',
  },
  hint: { color: colors.textMuted, fontSize: 13 },
  nav: { flexDirection: 'row', justifyContent: 'space-between' },
  navButton: { paddingVertical: 8, paddingHorizontal: 12 },
  disabled: { color: colors.placeholder },
  finished: { padding: 24, gap: 16, alignItems: 'center' },
  message: {
    color: colors.textSecondary,
    fontSize: 16,
    padding: 24,
    textAlign: 'center',
  },
})
