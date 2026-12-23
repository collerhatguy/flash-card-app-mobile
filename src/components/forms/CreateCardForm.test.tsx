import { fireEvent, render, screen } from '@testing-library/react-native'

import { fail, ok } from '@/utils/result'

import { CreateCardForm } from './CreateCardForm'

const frontInput = () => screen.getByTestId('card-front-input')
const backInput = () => screen.getByTestId('card-back-input')
const addButton = () => screen.getByTestId('card-submit-button')

describe('CreateCardForm', () => {
  it('submits the trimmed front and back', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok())
    await render(<CreateCardForm onSubmit={onSubmit} />)

    await fireEvent.changeText(frontInput(), ' hablar ')
    await fireEvent.changeText(backInput(), 'to speak')
    await fireEvent.press(addButton())

    expect(onSubmit).toHaveBeenCalledWith({ front: 'hablar', back: 'to speak' })
  })

  it('requires both a front and a back', async () => {
    const onSubmit = jest.fn()
    await render(<CreateCardForm onSubmit={onSubmit} />)

    await fireEvent.changeText(frontInput(), 'hablar')
    await fireEvent.press(addButton())

    expect(screen.getByTestId('card-back-error')).toHaveTextContent(
      'A card needs a back',
    )
    expect(screen.queryByTestId('card-front-error')).toBeNull()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the message from a failed submit and keeps the input', async () => {
    const onSubmit = jest.fn().mockResolvedValue(fail('Deck not found: x'))
    await render(<CreateCardForm onSubmit={onSubmit} />)

    await fireEvent.changeText(frontInput(), 'hablar')
    await fireEvent.changeText(backInput(), 'to speak')
    await fireEvent.press(addButton())

    expect(screen.getByTestId('card-form-error')).toHaveTextContent(
      'Deck not found: x',
    )
    expect(frontInput()).toHaveDisplayValue('hablar')
  })

  it('clears the fields and calls onCreated after a successful submit', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok())
    const onCreated = jest.fn()
    await render(<CreateCardForm onSubmit={onSubmit} onCreated={onCreated} />)

    await fireEvent.changeText(frontInput(), 'hablar')
    await fireEvent.changeText(backInput(), 'to speak')
    await fireEvent.press(addButton())

    expect(onCreated).toHaveBeenCalledTimes(1)
    expect(frontInput()).toHaveDisplayValue('')
    expect(backInput()).toHaveDisplayValue('')
  })
})
