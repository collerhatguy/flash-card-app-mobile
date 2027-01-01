import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import type { Result } from '@/types/result'
import { NEW_CARD_STATS } from '@/utils/cardStats'
import { fail, ok } from '@/utils/result'

import { CardListItem } from './CardListItem'

jest.mock('@/components/providers/DeckProvider', () => ({
  useDeck: jest.fn(),
}))

const card = { id: 'c1', front: 'hablar', back: 'to speak', bilateral: false, ...NEW_CARD_STATS }
const deleteButton = () => screen.getByTestId('card-delete-button')
const dialog = () => screen.queryByTestId('card-delete-dialog')

/** Presses Delete and then confirms in the popup. */
async function deleteAndConfirm() {
  await fireEvent.press(deleteButton())
  await fireEvent.press(screen.getByTestId('card-delete-confirm'))
}

function mockDeleteCard(
  deleteCard: jest.Mock<Promise<Result>> = jest.fn().mockResolvedValue(ok()),
) {
  jest
    .mocked(useDeck)
    .mockReturnValue({ deleteCard } as unknown as ReturnType<typeof useDeck>)
  return deleteCard
}

describe('CardListItem', () => {
  it('shows the front and back of the card', async () => {
    mockDeleteCard()
    await render(
      <CardListItem deckId="deck-1" card={card} onEdit={jest.fn()} />,
    )

    expect(screen.getByTestId('card-front')).toHaveTextContent('hablar')
    expect(screen.getByTestId('card-back')).toHaveTextContent('to speak')
  })

  it('calls onEdit when "Edit" is pressed', async () => {
    mockDeleteCard()
    const onEdit = jest.fn()
    await render(<CardListItem deckId="deck-1" card={card} onEdit={onEdit} />)

    const edit = screen.getByTestId('card-edit-button')
    expect(edit).toHaveAccessibleName('Edit card hablar')
    await fireEvent.press(edit)

    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('asks for confirmation before deleting', async () => {
    const deleteCard = mockDeleteCard()
    await render(
      <CardListItem deckId="deck-1" card={card} onEdit={jest.fn()} />,
    )

    expect(deleteButton()).toHaveAccessibleName('Delete card hablar')
    expect(dialog()).not.toBeOnTheScreen()

    await fireEvent.press(deleteButton())

    expect(dialog()).toHaveTextContent('"hablar" will be deleted', {
      exact: false,
    })
    expect(deleteCard).not.toHaveBeenCalled()
  })

  it('deletes once confirmed', async () => {
    const deleteCard = mockDeleteCard()
    await render(
      <CardListItem deckId="deck-1" card={card} onEdit={jest.fn()} />,
    )

    await deleteAndConfirm()

    expect(deleteCard).toHaveBeenCalledWith({ deckId: 'deck-1', cardId: 'c1' })
    expect(dialog()).not.toBeOnTheScreen()
  })

  it('does not delete when cancelled', async () => {
    const deleteCard = mockDeleteCard()
    await render(
      <CardListItem deckId="deck-1" card={card} onEdit={jest.fn()} />,
    )

    await fireEvent.press(deleteButton())
    await fireEvent.press(screen.getByTestId('card-delete-cancel'))

    expect(dialog()).not.toBeOnTheScreen()
    expect(deleteCard).not.toHaveBeenCalled()
  })

  it('disables the button while deleting', async () => {
    let finish: (result: Result) => void = () => {}
    mockDeleteCard(
      jest.fn(() => new Promise<Result>(resolve => (finish = resolve))),
    )
    await render(
      <CardListItem deckId="deck-1" card={card} onEdit={jest.fn()} />,
    )

    await deleteAndConfirm()

    expect(deleteButton()).toBeDisabled()
    expect(deleteButton()).toHaveTextContent('Deleting…')

    finish(ok())
    await waitFor(() => expect(deleteButton()).toBeEnabled())
  })

  it('shows the message when deleting fails', async () => {
    mockDeleteCard(jest.fn().mockResolvedValue(fail('Storage unavailable')))
    await render(
      <CardListItem deckId="deck-1" card={card} onEdit={jest.fn()} />,
    )

    await deleteAndConfirm()

    expect(screen.getByTestId('card-delete-error')).toHaveTextContent(
      'Storage unavailable',
    )
    expect(deleteButton()).toBeEnabled()
  })
})
