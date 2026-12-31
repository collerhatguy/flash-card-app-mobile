import { useState } from 'react'
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

import { buttonStyles, colors } from '@/constants/styles'
import type { Card } from '@/types/deck'

export type PracticeAnswer = 'success' | 'miss'

type Props = {
  card: Card
  onAnswer: (answer: PracticeAnswer) => void
}

export const FLIP_MS = 300
export const FLY_OFF_MS = 200
const SWIPE_DISTANCE = 120

export function PracticeCard({ card, onAnswer }: Props) {
  const { width } = useWindowDimensions()
  const [showingBack, setShowingBack] = useState(false)
  // 0 shows the front, 180 the back.
  const rotation = useSharedValue(0)
  const offsetX = useSharedValue(0)
  const leaving = useSharedValue(false)

  const flip = () => {
    const next = !showingBack
    setShowingBack(next)
    rotation.set(withTiming(next ? 180 : 0, { duration: FLIP_MS }))
  }

  const flyOff = (answer: PracticeAnswer) => {
    'worklet'
    if (leaving.get()) return
    leaving.set(true)
    const direction = answer === 'success' ? 1 : -1
    offsetX.set(
      withTiming(direction * width * 1.5, { duration: FLY_OFF_MS }, () => {
        scheduleOnRN(onAnswer, answer)
      }),
    )
  }

  const pan = usePanGesture({
    activeOffsetX: [-15, 15],
    failOffsetY: [-20, 20],
    onUpdate: event => {
      'worklet'
      if (!leaving.get()) offsetX.set(event.translationX)
    },
    onDeactivate: event => {
      'worklet'
      const thrown = event.translationX + event.velocityX * 0.2
      if (thrown > SWIPE_DISTANCE) flyOff('success')
      else if (thrown < -SWIPE_DISTANCE) flyOff('miss')
      else offsetX.set(withSpring(0))
    },
    testID: 'practice-card-pan',
  })

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.get() },
      { rotate: `${offsetX.get() / 20}deg` },
    ],
  }))
  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${rotation.get()}deg` }],
  }))
  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1000 },
      { rotateY: `${rotation.get() + 180}deg` },
    ],
  }))
  const successStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offsetX.get(), [0, SWIPE_DISTANCE], [0, 1], 'clamp'),
  }))
  const missStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offsetX.get(), [-SWIPE_DISTANCE, 0], [1, 0], 'clamp'),
  }))

  return (
    <View style={styles.container}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.cardArea, cardStyle]}>
          <Pressable
            style={styles.pressable}
            onPress={flip}
            accessibilityRole="button"
            accessibilityLabel={showingBack ? card.back : card.front}
            accessibilityHint={
              showingBack ? 'Shows the front again' : 'Shows the back'
            }
            accessibilityState={{ expanded: showingBack }}
            testID="practice-card"
          >
            <Animated.View
              style={[styles.face, frontStyle]}
              testID="practice-card-front"
            >
              <Text style={styles.side}>Front</Text>
              <Text style={styles.cardText}>{card.front}</Text>
              <Text style={styles.hint}>Tap to see the back</Text>
            </Animated.View>
            <Animated.View
              style={[styles.face, styles.back, backStyle]}
              testID="practice-card-back"
            >
              <Text style={styles.side}>Back</Text>
              <Text style={styles.cardText}>{card.back}</Text>
              <Text style={styles.hint}>Tap to see the front</Text>
            </Animated.View>
          </Pressable>

          <Animated.View
            style={[styles.stamp, styles.successStamp, successStampStyle]}
            pointerEvents="none"
          >
            <Text style={[styles.stampText, styles.successText]}>Got it</Text>
          </Animated.View>
          <Animated.View
            style={[styles.stamp, styles.missStamp, missStampStyle]}
            pointerEvents="none"
          >
            <Text style={[styles.stampText, styles.missText]}>Missed</Text>
          </Animated.View>
        </Animated.View>
      </GestureDetector>

      <View style={styles.answers}>
        <Pressable
          style={styles.answer}
          onPress={() => flyOff('miss')}
          accessibilityRole="button"
          accessibilityLabel="Missed"
          testID="practice-miss-button"
        >
          <Text style={buttonStyles.destructiveText}>✗ Missed</Text>
        </Pressable>
        <Text style={styles.swipeHint}>or swipe</Text>
        <Pressable
          style={styles.answer}
          onPress={() => flyOff('success')}
          accessibilityRole="button"
          accessibilityLabel="Got it"
          testID="practice-success-button"
        >
          <Text style={[buttonStyles.actionText, styles.successText]}>
            Got it ✓
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 16 },
  cardArea: { flex: 1, maxHeight: 360 },
  pressable: { flex: 1 },
  face: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: 12,
    backgroundColor: 'white',
    backfaceVisibility: 'hidden',
  },
  back: { backgroundColor: '#f2f7ff', borderColor: colors.primary },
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
  stamp: {
    position: 'absolute',
    top: 20,
    borderWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'white',
  },
  successStamp: {
    left: 20,
    borderColor: colors.success,
    transform: [{ rotate: '-12deg' }],
  },
  missStamp: {
    right: 20,
    borderColor: colors.danger,
    transform: [{ rotate: '12deg' }],
  },
  stampText: { fontSize: 20, fontWeight: '800', textTransform: 'uppercase' },
  successText: { color: colors.success },
  missText: { color: colors.danger },
  answers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  answer: { paddingVertical: 8, paddingHorizontal: 12 },
  swipeHint: { color: colors.textMuted, fontSize: 13 },
})
