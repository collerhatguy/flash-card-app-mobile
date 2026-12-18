import { useState } from 'react'
import { Button, StyleSheet, Text, TextInput, View } from 'react-native'

import type { Deck } from '@/types/deck'
import type { CreateDeckInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'

type Props = {
  /** Saves the deck, e.g. `input => deckService.createDeck(input)`. */
  onSubmit: (input: CreateDeckInput) => Promise<Result<Deck>>
  /** Called with the saved deck after a successful submit. */
  onCreated?: (deck: Deck) => void
}

export function CreateDeckForm({ onSubmit, onCreated }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    setError(null)

    if (!name.trim()) {
      setError('Deck name is required')
      return
    }

    setSubmitting(true)
    const result = await onSubmit({ name, description })
    setSubmitting(false)

    if (!result.success) {
      setError(result.message)
      return
    }

    setName('')
    setDescription('')
    onCreated?.(result.payload)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. Spanish verbs"
        accessibilityLabel="Deck name"
        testID="deck-name-input"
        editable={!submitting}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={description}
        onChangeText={setDescription}
        placeholder="Optional"
        accessibilityLabel="Deck description"
        testID="deck-description-input"
        multiline
        editable={!submitting}
      />

      {error ? (
        <Text style={styles.error} testID="deck-form-error">
          {error}
        </Text>
      ) : null}

      <Button
        testID="deck-submit-button"
        title={submitting ? 'Creating…' : 'Create deck'}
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
