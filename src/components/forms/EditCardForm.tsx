import { useMemo, useState } from 'react'
import { Button, Switch, Text, TextInput, View } from 'react-native'

import {
  formStyles,
  PLACEHOLDER_COLOR,
  textStyles,
} from '@/constants/styles'
import { useAsync } from '@/hooks/useAsync'
import { FormValidators, useForm } from '@/hooks/useForm'
import type { Card, Deck } from '@/types/deck'
import type { UpdateCardInput } from '@/types/inputs/card'
import type { Result } from '@/types/result'
import { cardKey } from '@/utils/cardKey'

type Props = {
  deck: Deck
  card: Card
  onSubmit: (input: UpdateCardInput) => Promise<Result<Card>>
  onSaved?: (card: Card) => void
}

type CardFormState = { front: string; back: string; bilateral: boolean }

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
    { front: card.front, back: card.back, bilateral: card.bilateral },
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
      deckId: deck.id,
      cardId: card.id,
      front: values.front.trim(),
      back: values.back.trim(),
      bilateral: values.bilateral,
    }
    // Saving without changes would only move the deck to the top of the list.
    if (
      input.front === card.front &&
      input.back === card.back &&
      input.bilateral === card.bilateral
    ) {
      onSaved?.(card)
      return
    }

    const result = await submitAsync.run(input)
    if (result.success) onSaved?.(result.payload)
  }

  return (
    <View style={formStyles.container}>
      <Text style={formStyles.label}>Front</Text>
      <TextInput
        style={[formStyles.input, formStyles.multiline]}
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
        <Text style={textStyles.error} testID="edit-card-front-error">
          {errors.front}
        </Text>
      )}

      <Text style={formStyles.label}>Back</Text>
      <TextInput
        style={[formStyles.input, formStyles.multiline]}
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
        <Text style={textStyles.error} testID="edit-card-back-error">
          {errors.back}
        </Text>
      )}

      <View style={formStyles.switchRow}>
        <View style={formStyles.switchText}>
          <Text style={formStyles.label}>Bilateral</Text>
          <Text style={formStyles.hint}>Practice can start with either side</Text>
        </View>
        <Switch
          value={values.bilateral}
          onValueChange={handleChange('bilateral')}
          disabled={submitAsync.isRunning}
          accessibilityLabel="Bilateral"
          accessibilityHint="Lets practice start with either side"
          testID="edit-card-bilateral-switch"
        />
      </View>

      {submitAsync.error && (
        <Text style={textStyles.error} testID="edit-card-form-error">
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
