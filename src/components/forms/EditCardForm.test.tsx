import { fireEvent, render, screen } from '@testing-library/react-native'

import type { Card, Deck } from '@/types/deck'
import type { Result } from '@/types/result'
import { NEW_CARD_STATS } from '@/utils/cardStats'
import { fail, ok } from '@/utils/result'

import { EditCardForm } from './EditCardForm'

const card: Card = {
  id: 'c1',
  front: 'hablar',
  back: 'to speak',
  bilateral: false,
  ...NEW_CARD_STATS,
}
const other: Card = {
  id: 'c2',
  front: 'comer',
  back: 'to eat',
  bilateral: false,
  ...NEW_CARD_STATS,
}
const deck: Deck = {
  id: 'deck-1',
  name: 'Spanish',
  description: '',
  cards: [card, other],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const frontInput = () => screen.getByTestId('edit-card-front-input')
const backInput = () => screen.getByTestId('edit-card-back-input')
const saveButton = () => screen.getByTestId('edit-card-submit-button')

describe('EditCardForm', () => {
  it("starts with the card's front and back", async () => {
    await render(<EditCardForm deck={deck} card={card} onSubmit={jest.fn()} />)

    expect(frontInput()).toHaveDisplayValue('hablar')
    expect(backInput()).toHaveDisplayValue('to speak')
  })

  it('submits the trimmed changes and calls onSaved', async () => {
    const saved = { ...card, back: 'to talk' }
    const onSubmit = jest.fn().mockResolvedValue(ok(saved))
    const onSaved = jest.fn()
    await render(
      <EditCardForm
        deck={deck}
        card={card}
        onSubmit={onSubmit}
        onSaved={onSaved}
      />,
    )

    await fireEvent.changeText(backInput(), '  to talk ')
    await fireEvent.press(saveButton())

    expect(onSubmit).toHaveBeenCalledWith({
      deckId: 'deck-1',
      cardId: 'c1',
      front: 'hablar',
      back: 'to talk',
      bilateral: false,
    })
    expect(onSaved).toHaveBeenCalledWith(saved)
  })

  it('requires both sides', async () => {
    const onSubmit = jest.fn()
    await render(<EditCardForm deck={deck} card={card} onSubmit={onSubmit} />)

    await fireEvent.changeText(frontInput(), ' ')
    await fireEvent.changeText(backInput(), '')
    await fireEvent.press(saveButton())

    expect(screen.getByTestId('edit-card-front-error')).toHaveTextContent(
      'A card needs a front',
    )
    expect(screen.getByTestId('edit-card-back-error')).toHaveTextContent(
      'A card needs a back',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("refuses another card's front and back, ignoring case", async () => {
    const onSubmit = jest.fn()
    await render(<EditCardForm deck={deck} card={card} onSubmit={onSubmit} />)

    await fireEvent.changeText(frontInput(), 'Comer')
    await fireEvent.changeText(backInput(), 'TO EAT')
    await fireEvent.press(saveButton())

    expect(screen.getByTestId('edit-card-back-error')).toHaveTextContent(
      'This deck already has a card with this front and back',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('lets a card change the case of its own sides', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok(card))
    await render(<EditCardForm deck={deck} card={card} onSubmit={onSubmit} />)

    await fireEvent.changeText(frontInput(), 'Hablar')
    await fireEvent.press(saveButton())

    expect(onSubmit).toHaveBeenCalledWith({
      deckId: 'deck-1',
      cardId: 'c1',
      front: 'Hablar',
      back: 'to speak',
      bilateral: false,
    })
  })

  it('saves when only the bilateral switch changed', async () => {
    const onSubmit = jest.fn().mockResolvedValue(ok(card))
    await render(<EditCardForm deck={deck} card={card} onSubmit={onSubmit} />)

    await fireEvent(
      screen.getByTestId('edit-card-bilateral-switch'),
      'valueChange',
      true,
    )
    await fireEvent.press(saveButton())

    expect(onSubmit).toHaveBeenCalledWith({
      deckId: 'deck-1',
      cardId: 'c1',
      front: 'hablar',
      back: 'to speak',
      bilateral: true,
    })
  })

  it('does not save when nothing changed', async () => {
    const onSubmit = jest.fn()
    const onSaved = jest.fn()
    await render(
      <EditCardForm
        deck={deck}
        card={card}
        onSubmit={onSubmit}
        onSaved={onSaved}
      />,
    )

    // Only whitespace was added, which would be trimmed away.
    await fireEvent.changeText(frontInput(), 'hablar ')
    await fireEvent.press(saveButton())

    expect(onSubmit).not.toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalledWith(card)
  })

  it('shows the message from a failed save and keeps the input', async () => {
    const onSubmit = jest.fn().mockResolvedValue(fail('Storage unavailable'))
    const onSaved = jest.fn()
    await render(
      <EditCardForm
        deck={deck}
        card={card}
        onSubmit={onSubmit}
        onSaved={onSaved}
      />,
    )

    await fireEvent.changeText(backInput(), 'to talk')
    await fireEvent.press(saveButton())

    expect(screen.getByTestId('edit-card-form-error')).toHaveTextContent(
      'Storage unavailable',
    )
    expect(backInput()).toHaveDisplayValue('to talk')
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('disables the button while saving', async () => {
    let finish!: (result: Result<Card>) => void
    const onSubmit = jest.fn(
      () => new Promise<Result<Card>>(resolve => (finish = resolve)),
    )
    await render(<EditCardForm deck={deck} card={card} onSubmit={onSubmit} />)

    await fireEvent.changeText(backInput(), 'to talk')
    // Not awaited: fireEvent.press would wait for the save to finish.
    const pressed = fireEvent.press(saveButton())

    expect(await screen.findByText('Saving…')).toBeOnTheScreen()
    expect(saveButton()).toBeDisabled()

    finish(ok({ ...card, back: 'to talk' }))
    await pressed
    expect(await screen.findByText('Save changes')).toBeOnTheScreen()
  })
})
