import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { buttonStyles, colors } from '@/constants/styles'
import type { Card } from '@/types/deck'
import { sortWorstFirst } from '@/utils/cardStats'

import { PracticeCard, type PracticeAnswer } from './PracticeCard'

type Props = {
  /** Shown worst score first. The order is set when each round starts. */
  cards: Card[]
  /** Called with each card as it is answered. */
  onAnswer?: (card: Card, answer: PracticeAnswer) => void
  onDone?: () => void
}

const cardCount = (n: number) => (n === 1 ? '1 card' : `${n} cards`)

/** A card, and how it is shown this round: bilateral ones may be reversed. */
type Turn = { card: Card; shown: Card }

function startRound(cards: Card[]): Turn[] {
  return sortWorstFirst(cards).map(card => {
    const reversed = card.bilateral && Math.random() < 0.5
    return {
      card,
      shown: reversed ? { ...card, front: card.back, back: card.front } : card,
    }
  })
}

export function PracticeSession({ cards, onAnswer, onDone }: Props) {
  const [round, setRound] = useState(() => startRound(cards))
  const [index, setIndex] = useState(0)
  const [missed, setMissed] = useState<Card[]>([])

  const answer = (result: PracticeAnswer) => {
    const { card } = round[index]
    if (result === 'miss') setMissed(current => [...current, card])
    setIndex(current => current + 1)
    onAnswer?.(card, result)
  }

  const start = (next: Card[]) => {
    setRound(startRound(next))
    setIndex(0)
    setMissed([])
  }

  if (cards.length === 0) {
    return (
      <Text style={styles.message} testID="practice-empty">
        This deck has no cards yet. Add some to practice.
      </Text>
    )
  }

  if (index >= round.length) {
    const right = round.length - missed.length
    return (
      <View style={styles.finished} testID="practice-finished">
        <Text style={styles.message} testID="practice-score">
          You got {right} of {cardCount(round.length)} right.
        </Text>
        {missed.length > 0 && (
          <Pressable
            style={buttonStyles.primary}
            // Taken from `cards`, whose stats include the round just finished.
            onPress={() =>
              start(cards.filter(c => missed.some(m => m.id === c.id)))
            }
            accessibilityRole="button"
            testID="practice-missed-button"
          >
            <Text style={buttonStyles.primaryText}>
              Practice the {cardCount(missed.length)} you missed
            </Text>
          </Pressable>
        )}
        <Pressable
          style={missed.length > 0 ? styles.textButton : buttonStyles.primary}
          onPress={() => start(cards)}
          accessibilityRole="button"
          testID="practice-restart-button"
        >
          <Text
            style={
              missed.length > 0
                ? buttonStyles.actionText
                : buttonStyles.primaryText
            }
          >
            Practice all {cardCount(cards.length)} again
          </Text>
        </Pressable>
        {onDone && (
          <Pressable
            style={styles.textButton}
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

  const { shown } = round[index]

  return (
    <View style={styles.container}>
      <Text style={styles.progress} testID="practice-progress">
        Card {index + 1} of {round.length}
      </Text>
      <PracticeCard
        key={`${shown.id}-${index}`}
        card={shown}
        onAnswer={answer}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 16 },
  progress: { color: colors.textMuted, textAlign: 'center' },
  finished: { padding: 24, gap: 16, alignItems: 'center' },
  textButton: { paddingVertical: 8, paddingHorizontal: 12 },
  message: {
    color: colors.textSecondary,
    fontSize: 16,
    padding: 24,
    textAlign: 'center',
  },
})
