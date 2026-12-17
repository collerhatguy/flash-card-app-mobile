import { fireEvent, render, screen } from '@testing-library/react-native'

import type { Deck } from '@/types/deck'
import { fail, ok } from '@/utils/result'

import { CreateDeckForm } from './CreateDeckForm'

const savedDeck: Deck = {
  id: 'deck-1',
  name: 'Spanish',
  description: 'Verbs',
  cards: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const nameInput = () => screen.getByTestId('deck-name-input')
const createButton = () => screen.getByTestId('deck-submit-button')

describe('CreateDeckForm', () => {
  it('submits the name and description', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok(savedDeck))
    await render(<CreateDeckForm onSubmit={onSubmit} />)

    await fireEvent.changeText(nameInput(), 'Spanish')
    await fireEvent.changeText(
      screen.getByTestId('deck-description-input'),
      'Verbs',
    )
    await fireEvent.press(createButton())

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Spanish',
      description: 'Verbs',
    })
  })

  it('has no card fields', async () => {
    await render(<CreateDeckForm onSubmit={jest.fn()} />)

    expect(screen.queryByTestId('card-front-input')).not.toBeOnTheScreen()
    expect(screen.queryByTestId('card-back-input')).not.toBeOnTheScreen()
  })

  it('requires a name before submitting', async () => {
    const onSubmit = jest.fn()
    await render(<CreateDeckForm onSubmit={onSubmit} />)

    await fireEvent.press(createButton())

    expect(screen.getByTestId('deck-form-error')).toHaveTextContent(
      'Deck name is required',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the message from a failed submit and keeps the input', async () => {
    const onSubmit = jest.fn().mockResolvedValue(fail('Storage unavailable'))
    const onCreated = jest.fn()
    await render(<CreateDeckForm onSubmit={onSubmit} onCreated={onCreated} />)

    await fireEvent.changeText(nameInput(), 'Spanish')
    await fireEvent.press(createButton())

    expect(screen.getByTestId('deck-form-error')).toHaveTextContent(
      'Storage unavailable',
    )
    expect(nameInput()).toHaveDisplayValue('Spanish')
    expect(onCreated).not.toHaveBeenCalled()
  })

  it('calls onCreated and clears the form after a successful submit', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok(savedDeck))
    const onCreated = jest.fn()
    await render(<CreateDeckForm onSubmit={onSubmit} onCreated={onCreated} />)

    await fireEvent.changeText(nameInput(), 'Spanish')
    await fireEvent.press(createButton())

    expect(onCreated).toHaveBeenCalledWith(savedDeck)
    expect(nameInput()).toHaveDisplayValue('')
  })
})
