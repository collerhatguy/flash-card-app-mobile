import { fireEvent, render, screen } from '@testing-library/react-native'

import type { Deck } from '@/types/deck'
import type { Result } from '@/types/result'
import { fail, ok } from '@/utils/result'

import { EditDeckForm } from './EditDeckForm'

const deck: Deck = {
  id: 'deck-1',
  name: 'Spanish',
  description: 'Verbs',
  cards: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const nameInput = () => screen.getByTestId('edit-deck-name-input')
const descriptionInput = () =>
  screen.getByTestId('edit-deck-description-input')
const saveButton = () => screen.getByTestId('edit-deck-submit-button')

describe('EditDeckForm', () => {
  it("starts with the deck's name and description", async () => {
    await render(<EditDeckForm deck={deck} onSubmit={jest.fn()} />)

    expect(nameInput()).toHaveDisplayValue('Spanish')
    expect(descriptionInput()).toHaveDisplayValue('Verbs')
  })

  it('submits the trimmed changes and calls onSaved', async () => {
    const saved = { ...deck, name: 'French', description: '' }
    const onSubmit = jest.fn().mockResolvedValue(ok(saved))
    const onSaved = jest.fn()
    await render(
      <EditDeckForm deck={deck} onSubmit={onSubmit} onSaved={onSaved} />,
    )

    await fireEvent.changeText(nameInput(), '  French ')
    await fireEvent.changeText(descriptionInput(), '  ')
    await fireEvent.press(saveButton())

    expect(onSubmit).toHaveBeenCalledWith({
      id: 'deck-1',
      name: 'French',
      description: '',
    })
    expect(onSaved).toHaveBeenCalledWith(saved)
  })

  it('requires a name', async () => {
    const onSubmit = jest.fn()
    await render(<EditDeckForm deck={deck} onSubmit={onSubmit} />)

    await fireEvent.changeText(nameInput(), '   ')
    await fireEvent.press(saveButton())

    expect(screen.getByTestId('edit-deck-name-error')).toHaveTextContent(
      'Deck name is required',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('does not save when nothing changed', async () => {
    const onSubmit = jest.fn()
    const onSaved = jest.fn()
    await render(
      <EditDeckForm deck={deck} onSubmit={onSubmit} onSaved={onSaved} />,
    )

    // Only whitespace was added, which would be trimmed away.
    await fireEvent.changeText(nameInput(), 'Spanish ')
    await fireEvent.press(saveButton())

    expect(onSubmit).not.toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalledWith(deck)
  })

  it('shows the message from a failed save and keeps the input', async () => {
    const onSubmit = jest.fn().mockResolvedValue(fail('Storage unavailable'))
    const onSaved = jest.fn()
    await render(
      <EditDeckForm deck={deck} onSubmit={onSubmit} onSaved={onSaved} />,
    )

    await fireEvent.changeText(nameInput(), 'French')
    await fireEvent.press(saveButton())

    expect(screen.getByTestId('edit-deck-form-error')).toHaveTextContent(
      'Storage unavailable',
    )
    expect(nameInput()).toHaveDisplayValue('French')
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('disables the button while saving', async () => {
    let finish!: (result: Result<Deck>) => void
    const onSubmit = jest.fn(
      () => new Promise<Result<Deck>>(resolve => (finish = resolve)),
    )
    await render(<EditDeckForm deck={deck} onSubmit={onSubmit} />)

    await fireEvent.changeText(nameInput(), 'French')
    // Not awaited: fireEvent.press would wait for the save to finish.
    const pressed = fireEvent.press(saveButton())

    expect(await screen.findByText('Saving…')).toBeOnTheScreen()
    expect(saveButton()).toBeDisabled()

    finish(ok({ ...deck, name: 'French' }))
    await pressed
    expect(await screen.findByText('Save changes')).toBeOnTheScreen()
  })
})
