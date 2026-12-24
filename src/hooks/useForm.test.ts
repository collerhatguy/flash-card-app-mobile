import { act, renderHook } from '@testing-library/react-native'

import { FormValidators, useForm } from './useForm'

type CardForm = { front: string; back: string }

const initial: CardForm = { front: '', back: '' }
const isComplete: FormValidators<CardForm> = {
  front: (state) => (state.front.trim() === '' ? 'Front is required' : undefined),
  back: (state) => {
    if (state.back.trim() === '') return 'Back is required'
  },
}

describe('useForm', () => {
  it('starts with the initial state', async () => {
    const { result } = await renderHook(() => useForm(initial, isComplete))

    expect(result.current.values).toEqual(initial)
    expect(result.current.isValid).toBe(false)
  })

  it('reports an error for each invalid field', async () => {
    const { result } = await renderHook(() => useForm(initial, isComplete))

    expect(result.current.errors).toEqual({
      front: 'Front is required',
      back: 'Back is required',
    })

    await act(async () => {
      result.current.setValue('front', 'Q')
    })

    expect(result.current.errors).toEqual({ front: undefined, back: 'Back is required' })
    expect(result.current.isValid).toBe(false)
  })

  it('passes the whole state to each validator', async () => {
    const validators: FormValidators<CardForm> = {
      back: (state) => (state.back === state.front ? 'Back must differ from front' : undefined),
    }
    const { result } = await renderHook(() => useForm({ front: 'A', back: 'A' }, validators))

    expect(result.current.errors).toEqual({ front: undefined, back: 'Back must differ from front' })
  })

  it('treats fields without a validator as valid', async () => {
    const { result } = await renderHook(() => useForm(initial))

    expect(result.current.errors).toEqual({ front: undefined, back: undefined })
    expect(result.current.isValid).toBe(true)
  })

  it('updates one field through its change handler', async () => {
    const { result } = await renderHook(() => useForm(initial, isComplete))

    await act(async () => {
      result.current.handleChange('front')('What is 2 + 2?')
    })

    expect(result.current.values).toEqual({ front: 'What is 2 + 2?', back: '' })
  })

  it('becomes valid once every validator passes', async () => {
    const { result } = await renderHook(() => useForm(initial, isComplete))

    await act(async () => {
      result.current.setValue('front', 'What is 2 + 2?')
      result.current.setValue('back', '4')
    })

    expect(result.current.isValid).toBe(true)
    expect(result.current.errors).toEqual({ front: undefined, back: undefined })
  })

  it('resets to the initial state', async () => {
    const { result } = await renderHook(() => useForm(initial, isComplete))

    await act(async () => {
      result.current.setValue('front', 'Q')
      result.current.setValue('back', 'A')
    })
    await act(async () => {
      result.current.reset()
    })

    expect(result.current.values).toEqual(initial)
    expect(result.current.isValid).toBe(false)
  })

  it('keeps the same handlers between renders', async () => {
    const { result, rerender } = await renderHook(() => useForm(initial, isComplete))
    const { setValue, reset } = result.current

    await rerender({})

    expect(result.current.setValue).toBe(setValue)
    expect(result.current.reset).toBe(reset)
  })
})
