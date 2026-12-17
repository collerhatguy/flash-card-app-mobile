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

const createButton = () => screen.getByRole('button', { name: 'Create deck' })

describe('CreateDeckForm', () => {
  it('submits the name and description', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok(savedDeck))
    await render(<CreateDeckForm onSubmit={onSubmit} />)

    await fireEvent.changeText(screen.getByLabelText('Deck name'), 'Spanish')
    await fireEvent.changeText(
      screen.getByLabelText('Deck description'),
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

    expect(screen.queryByLabelText(/front/i)).not.toBeOnTheScreen()
  })

  it('requires a name before submitting', async () => {
    const onSubmit = jest.fn()
    await render(<CreateDeckForm onSubmit={onSubmit} />)

    await fireEvent.press(createButton())

    expect(screen.getByText('Deck name is required')).toBeOnTheScreen()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the message from a failed submit and keeps the input', async () => {
    const onSubmit = jest.fn().mockResolvedValue(fail('Storage unavailable'))
    const onCreated = jest.fn()
    await render(<CreateDeckForm onSubmit={onSubmit} onCreated={onCreated} />)

    await fireEvent.changeText(screen.getByLabelText('Deck name'), 'Spanish')
    await fireEvent.press(createButton())

    expect(screen.getByText('Storage unavailable')).toBeOnTheScreen()
    expect(screen.getByLabelText('Deck name')).toHaveDisplayValue('Spanish')
    expect(onCreated).not.toHaveBeenCalled()
  })

  it('calls onCreated and clears the form after a successful submit', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok(savedDeck))
    const onCreated = jest.fn()
    await render(<CreateDeckForm onSubmit={onSubmit} onCreated={onCreated} />)

    await fireEvent.changeText(screen.getByLabelText('Deck name'), 'Spanish')
    await fireEvent.press(createButton())

    expect(onCreated).toHaveBeenCalledWith(savedDeck)
    expect(screen.getByLabelText('Deck name')).toHaveDisplayValue('')
  })
})
