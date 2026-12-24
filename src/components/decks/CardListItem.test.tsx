import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import type { Result } from '@/types/result'
import { fail, ok } from '@/utils/result'

import { CardListItem } from './CardListItem'

jest.mock('@/components/providers/DeckProvider', () => ({
  useDeck: jest.fn(),
}))

const card = { id: 'c1', front: 'hablar', back: 'to speak' }
const deleteButton = () => screen.getByTestId('card-delete-button')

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
    await render(<CardListItem deckId="deck-1" card={card} />)

    expect(screen.getByTestId('card-front')).toHaveTextContent('hablar')
    expect(screen.getByTestId('card-back')).toHaveTextContent('to speak')
  })

  it('deletes the card from its deck', async () => {
    const deleteCard = mockDeleteCard()
    await render(<CardListItem deckId="deck-1" card={card} />)

    expect(deleteButton()).toHaveAccessibleName('Delete card hablar')
    await fireEvent.press(deleteButton())

    expect(deleteCard).toHaveBeenCalledWith('deck-1', 'c1')
  })

  it('disables the button while deleting', async () => {
    let finish: (result: Result) => void = () => {}
    mockDeleteCard(
      jest.fn(() => new Promise<Result>(resolve => (finish = resolve))),
    )
    await render(<CardListItem deckId="deck-1" card={card} />)

    // press waits for the handler's promise, which is still pending here.
    const pressed = fireEvent.press(deleteButton())

    await waitFor(() => expect(deleteButton()).toBeDisabled())
    expect(deleteButton()).toHaveTextContent('Deleting…')

    finish(ok())
    await waitFor(() => expect(deleteButton()).toBeEnabled())
    await pressed
  })

  it('shows the message when deleting fails', async () => {
    mockDeleteCard(jest.fn().mockResolvedValue(fail('Storage unavailable')))
    await render(<CardListItem deckId="deck-1" card={card} />)

    await fireEvent.press(deleteButton())

    expect(screen.getByTestId('card-delete-error')).toHaveTextContent(
      'Storage unavailable',
    )
    expect(deleteButton()).toBeEnabled()
  })
})
