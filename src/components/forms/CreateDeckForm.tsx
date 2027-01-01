import { useState } from 'react'
import { Button, Text, TextInput, View } from 'react-native'

import {
  formStyles,
  PLACEHOLDER_COLOR,
  textStyles,
} from '@/constants/styles'
import { useAsync } from '@/hooks/useAsync'
import { FormValidators, useForm } from '@/hooks/useForm'
import type { Deck } from '@/types/deck'
import type { CreateDeckInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'

type Props = {
  onSubmit: (input: CreateDeckInput) => Promise<Result<Deck>>
  onCreated?: (deck: Deck) => void
}

type DeckFormState = { name: string; description: string }

const initialState: DeckFormState = { name: '', description: '' }

const validators: FormValidators<DeckFormState> = {
  name: ({ name }) => (name.trim() ? undefined : 'Deck name is required'),
}

export function CreateDeckForm({ onSubmit, onCreated }: Props) {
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

    const result = await submitAsync.run(values)
    if (!result.success) return

    reset()
    setShowErrors(false)
    onCreated?.(result.payload)
  }

  return (
    <View style={formStyles.container}>
      <Text style={formStyles.label}>Name</Text>
      <TextInput
        style={formStyles.input}
        value={values.name}
        onChangeText={handleChange('name')}
        placeholder="e.g. Spanish verbs"
        placeholderTextColor={PLACEHOLDER_COLOR}
        accessibilityLabel="Deck name"
        testID="deck-name-input"
        editable={!submitAsync.isRunning}
      />
      {showErrors && errors.name && (
        <Text style={textStyles.error} testID="deck-name-error">
          {errors.name}
        </Text>
      )}

      <Text style={formStyles.label}>Description</Text>
      <TextInput
        style={[formStyles.input, formStyles.multiline]}
        value={values.description}
        onChangeText={handleChange('description')}
        placeholder="Optional"
        placeholderTextColor={PLACEHOLDER_COLOR}
        accessibilityLabel="Deck description"
        testID="deck-description-input"
        multiline
        editable={!submitAsync.isRunning}
      />

      {submitAsync.error && (
        <Text style={textStyles.error} testID="deck-form-error">
          {submitAsync.error}
        </Text>
      )}

      <Button
        testID="deck-submit-button"
        title={submitAsync.isRunning ? 'Creating…' : 'Create deck'}
        onPress={submit}
        disabled={submitAsync.isRunning}
      />
    </View>
  )
}
