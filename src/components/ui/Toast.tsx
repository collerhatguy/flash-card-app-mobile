import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Animated, StyleSheet, Text } from 'react-native'

type Props = {
  /** The text to show. The toast is hidden while this is empty. */
  message?: string
  /** Called once the toast has finished hiding, so the owner can clear `message`. */
  onHide: () => void
  /** How long the toast stays fully visible, in milliseconds. */
  duration?: number
  testID?: string
}

const FADE_MS = 200

/**
 * A short notice that fades in near the bottom of its parent and hides itself.
 * Render it inside a container that fills the screen.
 */
export function Toast({ message, onHide, duration = 2000, testID }: Props) {
  const [opacity] = useState(() => new Animated.Value(0))
  const onHideRef = useRef(onHide)
  useLayoutEffect(() => {
    onHideRef.current = onHide
  })

  useEffect(() => {
    if (!message) return

    opacity.setValue(0)
    const animation = Animated.sequence([
      Animated.timing(opacity, {
        toValue: 1,
        duration: FADE_MS,
        useNativeDriver: true,
      }),
      Animated.delay(duration),
      Animated.timing(opacity, {
        toValue: 0,
        duration: FADE_MS,
        useNativeDriver: true,
      }),
    ])
    animation.start(({ finished }) => {
      if (finished) onHideRef.current()
    })
    return () => animation.stop()
  }, [message, duration, opacity])

  if (!message) return null

  return (
    <Animated.View
      style={[styles.toast, { opacity }]}
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID={testID}
    >
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 32,
    backgroundColor: '#1e7e34',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  text: { color: 'white', fontSize: 16, fontWeight: '600' },
})
