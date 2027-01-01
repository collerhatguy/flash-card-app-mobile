import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'

import { useDeck } from '@/components/providers/DeckProvider'
import type { Deck } from '@/types/deck'
import type { Result } from '@/types/result'
import { NEW_CARD_STATS } from '@/utils/cardStats'
import { fail, ok } from '@/utils/result'

import { DeckListItem } from './DeckListItem'

jest.mock('@/components/providers/DeckProvider', () => ({
  useDeck: jest.fn(),
}))

/** Mocks useDeck with the deleteDeck given; card items also need deleteCard. */
function mockDeleteDeck(
  deleteDeck: jest.Mock<Promise<Result>> = jest.fn().mockResolvedValue(ok()),
) {
  jest.mocked(useDeck).mockReturnValue({
    deleteDeck,
    deleteCard: jest.fn(),
  } as unknown as ReturnType<typeof useDeck>)
  return deleteDeck
}

beforeEach(() => {
  mockDeleteDeck()
})

const deleteButton = () => screen.getByTestId('deck-delete-button')
const dialog = () => screen.queryByTestId('deck-delete-dialog')

/** Presses Delete and then confirms in the popup. */
async function deleteAndConfirm() {
  await fireEvent.press(deleteButton())
  await fireEvent.press(screen.getByTestId('deck-delete-confirm'))
}

function makeDeck(overrides: Partial<Deck> = {}): Deck {
  return {
    id: 'deck-1',
    name: 'Spanish',
    description: 'Verbs',
    cards: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

const card = (n: number) => ({
  id: `c${n}`,
  front: `front ${n}`,
  back: `back ${n}`,
  bilateral: false,
  ...NEW_CARD_STATS,
})
const toggle = () => screen.getByTestId('deck-toggle-cards-button')

describe('DeckListItem', () => {
  it('shows the name and description', async () => {
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    expect(screen.getByTestId('deck-name')).toHaveTextContent('Spanish')
    expect(screen.getByTestId('deck-description')).toHaveTextContent('Verbs')
  })

  it('leaves out an empty description', async () => {
    await render(
      <DeckListItem
        deck={makeDeck({ description: '' })}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    expect(screen.queryByTestId('deck-description')).not.toBeOnTheScreen()
  })

  it.each([
    [0, '0 cards'],
    [1, '1 card'],
    [2, '2 cards'],
  ])('shows %i cards as "%s"', async (count, label) => {
    const cards = Array.from({ length: count }, (_, i) => card(i))
    await render(
      <DeckListItem
        deck={makeDeck({ cards })}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    expect(screen.getByTestId('deck-card-count')).toHaveTextContent(label)
  })

  it('calls onAddCard when "Add card" is pressed', async () => {
    const onAddCard = jest.fn()
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={onAddCard}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await fireEvent.press(screen.getByTestId('deck-add-card-button'))

    expect(onAddCard).toHaveBeenCalledTimes(1)
  })

  it('calls onPractice when "Practice" is pressed', async () => {
    const onPractice = jest.fn()
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={onPractice}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await fireEvent.press(screen.getByTestId('deck-practice-button'))

    expect(onPractice).toHaveBeenCalledTimes(1)
  })

  it('calls onEdit when "Edit" is pressed', async () => {
    const onEdit = jest.fn()
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={onEdit}
        onEditCard={jest.fn()}
      />,
    )

    await fireEvent.press(screen.getByTestId('deck-edit-button'))

    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it('shows and hides the cards', async () => {
    await render(
      <DeckListItem
        deck={makeDeck({ cards: [card(1), card(2)] })}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )
    expect(screen.queryByTestId('card-front')).not.toBeOnTheScreen()
    expect(toggle()).toBeCollapsed()

    await fireEvent.press(toggle())
    expect(screen.getAllByTestId('card-front')[0]).toHaveTextContent('front 1')
    expect(screen.getAllByTestId('card-back')[1]).toHaveTextContent('back 2')
    expect(toggle()).toBeExpanded()

    await fireEvent.press(toggle())
    expect(screen.queryByTestId('card-front')).not.toBeOnTheScreen()
  })

  it('calls onEditCard with the card whose "Edit" is pressed', async () => {
    const onEditCard = jest.fn()
    await render(
      <DeckListItem
        deck={makeDeck({ cards: [card(1), card(2)] })}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={onEditCard}
      />,
    )

    await fireEvent.press(toggle())
    await fireEvent.press(screen.getAllByTestId('card-edit-button')[1])

    expect(onEditCard).toHaveBeenCalledWith(card(2))
  })

  it('says there are no cards when an empty deck is opened', async () => {
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await fireEvent.press(toggle())

    expect(screen.getByTestId('deck-no-cards')).toHaveTextContent(
      'No cards yet.',
    )
  })

  it('asks for confirmation before deleting', async () => {
    const deleteDeck = mockDeleteDeck()
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    expect(deleteButton()).toHaveAccessibleName('Delete deck Spanish')
    expect(dialog()).not.toBeOnTheScreen()

    await fireEvent.press(deleteButton())

    expect(dialog()).toHaveTextContent('"Spanish" will be deleted', {
      exact: false,
    })
    expect(deleteDeck).not.toHaveBeenCalled()
  })

  it('says how many cards will go with the deck', async () => {
    await render(
      <DeckListItem
        deck={makeDeck({ cards: [card(1), card(2)] })}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await fireEvent.press(deleteButton())

    expect(dialog()).toHaveTextContent(
      '"Spanish" and its 2 cards will be deleted',
      {
        exact: false,
      },
    )
  })

  it('deletes once confirmed', async () => {
    const deleteDeck = mockDeleteDeck()
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await deleteAndConfirm()

    expect(deleteDeck).toHaveBeenCalledWith('deck-1')
    expect(dialog()).not.toBeOnTheScreen()
  })

  it('does not delete when cancelled', async () => {
    const deleteDeck = mockDeleteDeck()
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await fireEvent.press(deleteButton())
    await fireEvent.press(screen.getByTestId('deck-delete-cancel'))

    expect(dialog()).not.toBeOnTheScreen()
    expect(deleteDeck).not.toHaveBeenCalled()
  })

  it('disables the delete button while deleting', async () => {
    let finish: (result: Result) => void = () => {}
    mockDeleteDeck(
      jest.fn(() => new Promise<Result>(resolve => (finish = resolve))),
    )
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await deleteAndConfirm()

    expect(deleteButton()).toBeDisabled()
    expect(deleteButton()).toHaveTextContent('Deleting…')

    finish(ok())
    await waitFor(() => expect(deleteButton()).toBeEnabled())
  })

  it('shows the message when deleting fails', async () => {
    mockDeleteDeck(jest.fn().mockResolvedValue(fail('Storage unavailable')))
    await render(
      <DeckListItem
        deck={makeDeck()}
        onAddCard={jest.fn()}
        onPractice={jest.fn()}
        onEdit={jest.fn()}
        onEditCard={jest.fn()}
      />,
    )

    await deleteAndConfirm()

    expect(screen.getByTestId('deck-delete-error')).toHaveTextContent(
      'Storage unavailable',
    )
    expect(deleteButton()).toBeEnabled()
  })
})
