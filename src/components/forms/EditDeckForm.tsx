import { useState } from 'react'
import { Button, Text, TextInput, View } from 'react-native'

import { formStyles, PLACEHOLDER_COLOR, textStyles } from '@/constants/styles'
import { useAsync } from '@/hooks/useAsync'
import { FormValidators, useForm } from '@/hooks/useForm'
import type { Deck } from '@/types/deck'
import type { UpdateDeckInput } from '@/types/inputs/deck'
import type { Result } from '@/types/result'

type Props = {
  deck: Deck
  onSubmit: (input: UpdateDeckInput) => Promise<Result<Deck>>
  onSaved?: (deck: Deck) => void
}

type DeckFormState = { name: string; description: string }

const validators: FormValidators<DeckFormState> = {
  name: ({ name }) => (name.trim() ? undefined : 'Deck name is required'),
}

export function EditDeckForm({ deck, onSubmit, onSaved }: Props) {
  const { values, errors, isValid, handleChange } = useForm<DeckFormState>(
    { name: deck.name, description: deck.description },
    validators,
  )
  // Field errors stay hidden until the first submit attempt.
  const [showErrors, setShowErrors] = useState(false)
  const submitAsync = useAsync(onSubmit)

  const submit = async () => {
    submitAsync.clearError()
    setShowErrors(true)

    if (!isValid) return

    const input = {
      name: values.name.trim(),
      description: values.description.trim(),
    }
    // Saving without changes would only move the deck to the top of the list.
    if (input.name === deck.name && input.description === deck.description) {
      onSaved?.(deck)
      return
    }

    const result = await submitAsync.run({ ...input, id: deck.id })
    if (result.success) onSaved?.(result.payload)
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
        testID="edit-deck-name-input"
        editable={!submitAsync.isRunning}
      />
      {showErrors && errors.name && (
        <Text style={textStyles.error} testID="edit-deck-name-error">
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
        testID="edit-deck-description-input"
        multiline
        editable={!submitAsync.isRunning}
      />

      {submitAsync.error && (
        <Text style={textStyles.error} testID="edit-deck-form-error">
          {submitAsync.error}
        </Text>
      )}

      <Button
        testID="edit-deck-submit-button"
        title={submitAsync.isRunning ? 'Saving…' : 'Save changes'}
        onPress={submit}
        disabled={submitAsync.isRunning}
      />
    </View>
  )
}
