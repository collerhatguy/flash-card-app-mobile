import { useState } from 'react'
import { Button, StyleSheet, Text, TextInput, View } from 'react-native'

import type { CardInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'

type Props = {
  /** Saves the card to a deck. */
  onSubmit: (input: CardInput) => Promise<Result<unknown>>
  /** Called after a successful submit. */
  onCreated?: () => void
}

/** Adds one card at a time; the fields clear after each save so the next can be typed. */
export function CreateCardForm({ onSubmit, onCreated }: Props) {
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    setError(null)

    if (!front.trim() || !back.trim()) {
      setError('A card needs both a front and a back')
      return
    }

    setSubmitting(true)
    const result = await onSubmit({ front: front.trim(), back: back.trim() })
    setSubmitting(false)

    if (!result.success) {
      setError(result.message)
      return
    }

    setFront('')
    setBack('')
    onCreated?.()
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Front</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={front}
        onChangeText={setFront}
        placeholder="Question or term"
        accessibilityLabel="Card front"
        testID="card-front-input"
        multiline
        editable={!submitting}
      />

      <Text style={styles.label}>Back</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={back}
        onChangeText={setBack}
        placeholder="Answer or definition"
        accessibilityLabel="Card back"
        testID="card-back-input"
        multiline
        editable={!submitting}
      />

      {error ? (
        <Text style={styles.error} testID="card-form-error">
          {error}
        </Text>
      ) : null}

      <Button
        testID="card-submit-button"
        title={submitting ? 'Adding…' : 'Add card'}
        onPress={submit}
        disabled={submitting}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  label: { fontSize: 16, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: 'crimson' },
})
