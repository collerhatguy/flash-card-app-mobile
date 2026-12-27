import { useMemo, useState } from 'react'
import { Button, StyleSheet, Text, TextInput, View } from 'react-native'

import { useAsync } from '@/hooks/useAsync'
import { FormValidators, useForm } from '@/hooks/useForm'
import type { Card, Deck } from '@/types/deck'
import type { UpdateCardInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'
import { cardKey } from '@/utils/cardKey'

type Props = {
  deck: Deck
  card: Card
  onSubmit: (input: UpdateCardInput) => Promise<Result<Card>>
  onSaved?: (card: Card) => void
}

type CardFormState = { front: string; back: string }

const PLACEHOLDER_COLOR = '#888'

export function EditCardForm({ deck, card, onSubmit, onSaved }: Props) {
  const validators = useMemo<FormValidators<CardFormState>>(() => {
    // The card may keep its own sides, but not take another card's.
    const taken = new Set(
      deck.cards.filter(c => c.id !== card.id).map(cardKey),
    )
    return {
      front: ({ front }) => (front.trim() ? undefined : 'A card needs a front'),
      back: ({ front, back }) => {
        if (!back.trim()) return 'A card needs a back'
        if (front.trim() && taken.has(cardKey({ front, back }))) {
          return 'This deck already has a card with this front and back'
        }
      },
    }
  }, [deck, card.id])

  const { values, errors, isValid, handleChange } = useForm<CardFormState>(
    { front: card.front, back: card.back },
    validators,
  )
  // Field errors stay hidden until the first submit attempt.
  const [showErrors, setShowErrors] = useState(false)
  const submitAsync = useAsync(onSubmit)

  const submit = async () => {
    submitAsync.clearError()
    setShowErrors(true)

    if (!isValid) return

    const input = { front: values.front.trim(), back: values.back.trim() }
    // Saving without changes would only move the deck to the top of the list.
    if (input.front === card.front && input.back === card.back) {
      onSaved?.(card)
      return
    }

    const result = await submitAsync.run(input)
    if (result.success) onSaved?.(result.payload)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Front</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={values.front}
        onChangeText={handleChange('front')}
        placeholder="Question or term"
        placeholderTextColor={PLACEHOLDER_COLOR}
        accessibilityLabel="Card front"
        testID="edit-card-front-input"
        multiline
        editable={!submitAsync.isRunning}
      />
      {showErrors && errors.front && (
        <Text style={styles.error} testID="edit-card-front-error">
          {errors.front}
        </Text>
      )}

      <Text style={styles.label}>Back</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={values.back}
        onChangeText={handleChange('back')}
        placeholder="Answer or definition"
        placeholderTextColor={PLACEHOLDER_COLOR}
        accessibilityLabel="Card back"
        testID="edit-card-back-input"
        multiline
        editable={!submitAsync.isRunning}
      />
      {showErrors && errors.back && (
        <Text style={styles.error} testID="edit-card-back-error">
          {errors.back}
        </Text>
      )}

      {submitAsync.error && (
        <Text style={styles.error} testID="edit-card-form-error">
          {submitAsync.error}
        </Text>
      )}

      <Button
        testID="edit-card-submit-button"
        title={submitAsync.isRunning ? 'Saving…' : 'Save changes'}
        onPress={submit}
        disabled={submitAsync.isRunning}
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
    color: '#000',
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: 'crimson' },
})
