import { useMemo, useState } from 'react'
import {
  Button,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import { Toast } from '@/components/ui/Toast'
import {
  formStyles,
  PLACEHOLDER_COLOR,
  textStyles,
} from '@/constants/styles'
import { useAsync } from '@/hooks/useAsync'
import { FormValidators, useForm } from '@/hooks/useForm'
import { cardKey } from '@/utils/cardKey'

type Props = {
  onCreated?: () => void
}

type CardFormState = { front: string; back: string; bilateral: boolean }

const initialState: CardFormState = { front: '', back: '', bilateral: false }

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
  const [toastMessage, setToastMessage] = useState<string>()
  const submitAsync = useAsync(addCard)

  const submit = async () => {
    submitAsync.clearError()
    setShowErrors(true)

    if (!isValid) return

    const card = {
      front: values.front.trim(),
      back: values.back.trim(),
      bilateral: values.bilateral,
    }
    const result = await submitAsync.run(card)
    if (!result.success) return

    reset()
    setShowErrors(false)
    setToastMessage('Card created')
    onCreated?.()
  }

  return (
    <View style={styles.screen}>
      <View style={formStyles.container}>
        <Text style={formStyles.label}>Front</Text>
        <TextInput
          style={[formStyles.input, formStyles.multiline]}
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
          <Text style={textStyles.error} testID="card-front-error">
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
          testID="card-back-input"
          multiline
          editable={!submitAsync.isRunning}
        />
        {showErrors && errors.back && (
          <Text style={textStyles.error} testID="card-back-error">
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
            testID="card-bilateral-switch"
          />
        </View>

        {(submitAsync.error ?? selectedDeckError) && (
          <Text style={textStyles.error} testID="card-form-error">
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

      {toastMessage && (
        <Toast
          message={toastMessage}
          onHide={() => setToastMessage(undefined)}
          testID="card-created-toast"
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
})
