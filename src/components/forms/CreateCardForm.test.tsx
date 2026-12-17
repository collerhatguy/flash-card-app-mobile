import { fireEvent, render, screen } from '@testing-library/react-native'

import { fail, ok } from '@/utils/result'

import { CreateCardForm } from './CreateCardForm'

const addButton = () => screen.getByRole('button', { name: 'Add card' })

describe('CreateCardForm', () => {
  it('submits the trimmed front and back', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok())
    await render(<CreateCardForm onSubmit={onSubmit} />)

    await fireEvent.changeText(screen.getByLabelText('Card front'), ' hablar ')
    await fireEvent.changeText(screen.getByLabelText('Card back'), 'to speak')
    await fireEvent.press(addButton())

    expect(onSubmit).toHaveBeenCalledWith({ front: 'hablar', back: 'to speak' })
  })

  it('requires both a front and a back', async () => {
    const onSubmit = jest.fn()
    await render(<CreateCardForm onSubmit={onSubmit} />)

    await fireEvent.changeText(screen.getByLabelText('Card front'), 'hablar')
    await fireEvent.press(addButton())

    expect(
      screen.getByText('A card needs both a front and a back'),
    ).toBeOnTheScreen()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the message from a failed submit and keeps the input', async () => {
    const onSubmit = jest.fn().mockResolvedValue(fail('Deck not found: x'))
    await render(<CreateCardForm onSubmit={onSubmit} />)

    await fireEvent.changeText(screen.getByLabelText('Card front'), 'hablar')
    await fireEvent.changeText(screen.getByLabelText('Card back'), 'to speak')
    await fireEvent.press(addButton())

    expect(screen.getByText('Deck not found: x')).toBeOnTheScreen()
    expect(screen.getByLabelText('Card front')).toHaveDisplayValue('hablar')
  })

  it('clears the fields and calls onCreated after a successful submit', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok())
    const onCreated = jest.fn()
    await render(<CreateCardForm onSubmit={onSubmit} onCreated={onCreated} />)

    await fireEvent.changeText(screen.getByLabelText('Card front'), 'hablar')
    await fireEvent.changeText(screen.getByLabelText('Card back'), 'to speak')
    await fireEvent.press(addButton())

    expect(onCreated).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('Card front')).toHaveDisplayValue('')
    expect(screen.getByLabelText('Card back')).toHaveDisplayValue('')
  })
})
