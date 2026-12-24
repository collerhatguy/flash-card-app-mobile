import { useMemo, useState } from 'react'
import { Button, StyleSheet, Text, TextInput, View } from 'react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import { Toast } from '@/components/ui/Toast'
import { useAsync } from '@/hooks/useAsync'
import { FormValidators, useForm } from '@/hooks/useForm'
import type { CardInput } from '@/types/inputs/deck'

type CardSides = Pick<CardInput, 'front' | 'back'>

type Props = {
  onCreated?: () => void
}

type CardFormState = { front: string; back: string }

const initialState: CardFormState = { front: '', back: '' }

const PLACEHOLDER_COLOR = '#888'

/** Two cards match if their sides do, ignoring case and surrounding spaces. */
const cardKey = ({ front, back }: CardSides) =>
  JSON.stringify([front.trim().toLowerCase(), back.trim().toLowerCase()])

/** Adds cards to the deck selected in `DeckProvider`. */
export function CreateCardForm({ onCreated }: Props) {
  const { selectedDeck, selectedDeckError, addCard } = useDeck()

  const validators = useMemo<FormValidators<CardFormState>>(() => {
    const taken = new Set(selectedDeck?.cards.map(cardKey))
    return {
      front: ({ front }) => (front.trim() ? undefined : 'A card needs a front'),
      back: ({ front, back }) => {
        if (!back.trim()) return 'A card needs a back'
        if (front.trim() && taken.has(cardKey({ front, back }))) {
          return 'This deck already has a card with this front and back'
        }
      },
    }
  }, [selectedDeck])

  const { values, errors, isValid, handleChange, reset } = useForm(
    initialState,
    validators,
  )
  // Field errors stay hidden until the first submit attempt.
  const [showErrors, setShowErrors] = useState(false)
  // Bumped on each success so the toast replays even with the same message.
  const [toastId, setToastId] = useState(0)
  const [toastMessage, setToastMessage] = useState<string>()
  const submitAsync = useAsync(addCard)

  const submit = async () => {
    submitAsync.clearError()
    setShowErrors(true)

    if (!isValid) return

    const card = { front: values.front.trim(), back: values.back.trim() }
    const result = await submitAsync.run(card)
    if (!result.success) return

    reset()
    setShowErrors(false)
    setToastId(id => id + 1)
    setToastMessage('Card created')
    onCreated?.()
  }

  return (
    <View style={styles.screen}>
      <View style={styles.container}>
        <Text style={styles.label}>Front</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={values.front}
          onChangeText={handleChange('front')}
          placeholder="Question or term"
          placeholderTextColor={PLACEHOLDER_COLOR}
          accessibilityLabel="Card front"
          testID="card-front-input"
          multiline
          editable={!submitAsync.isRunning}
        />
        {showErrors && errors.front && (
          <Text style={styles.error} testID="card-front-error">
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
          testID="card-back-input"
          multiline
          editable={!submitAsync.isRunning}
        />
        {showErrors && errors.back && (
          <Text style={styles.error} testID="card-back-error">
            {errors.back}
          </Text>
        )}

        {(submitAsync.error ?? selectedDeckError) && (
          <Text style={styles.error} testID="card-form-error">
            {submitAsync.error ?? selectedDeckError}
          </Text>
        )}

        <Button
          testID="card-submit-button"
          title={submitAsync.isRunning ? 'Adding…' : 'Add card'}
          onPress={submit}
          disabled={submitAsync.isRunning}
        />
      </View>

      <Toast
        key={toastId}
        message={toastMessage}
        onHide={() => setToastMessage(undefined)}
        testID="card-created-toast"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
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
