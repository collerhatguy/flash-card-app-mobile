import { useState } from 'react'
import { Button, StyleSheet, Text, TextInput, View } from 'react-native'

import { useAsync } from '@/hooks/useAsync'
import { FormValidators, useForm } from '@/hooks/useForm'
import type { CardInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'

type Props = {
  onSubmit: (input: CardInput) => Promise<Result<unknown>>
  onCreated?: () => void
}

type CardFormState = { front: string; back: string }

const initialState: CardFormState = { front: '', back: '' }

const validators: FormValidators<CardFormState> = {
  front: ({ front }) => (front.trim() ? undefined : 'A card needs a front'),
  back: ({ back }) => (back.trim() ? undefined : 'A card needs a back'),
}

export function CreateCardForm({ onSubmit, onCreated }: Props) {
  const { values, errors, isValid, handleChange, reset } = useForm(
    initialState,
    validators,
  )
  // Field errors stay hidden until the first submit attempt.
  const [showErrors, setShowErrors] = useState(false)
  const submitAsync = useAsync(onSubmit)

  const submit = async () => {
    submitAsync.clearError()
    setShowErrors(true)

    if (!isValid) return

    const result = await submitAsync.run({
      front: values.front.trim(),
      back: values.back.trim(),
    })
    if (!result.success) return

    reset()
    setShowErrors(false)
    onCreated?.()
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Front</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={values.front}
        onChangeText={handleChange('front')}
        placeholder="Question or term"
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

      {submitAsync.error && (
        <Text style={styles.error} testID="card-form-error">
          {submitAsync.error}
        </Text>
      )}

      <Button
        testID="card-submit-button"
        title={submitAsync.isRunning ? 'Adding…' : 'Add card'}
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
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: 'crimson' },
})
