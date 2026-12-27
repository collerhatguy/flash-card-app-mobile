import { fireEvent, render, screen } from '@testing-library/react-native'

import type { Card } from '@/types/deck'

import { PracticeSession } from './PracticeSession'

const cards: Card[] = [
  { id: 'c1', front: 'hablar', back: 'to speak' },
  { id: 'c2', front: 'comer', back: 'to eat' },
]

const cardText = () => screen.getByTestId('practice-card-text')
const flip = () => fireEvent.press(screen.getByTestId('practice-card'))
const next = () => fireEvent.press(screen.getByTestId('practice-next-button'))
const previous = () =>
  fireEvent.press(screen.getByTestId('practice-previous-button'))

describe('PracticeSession', () => {
  it('shows the front of the first card', async () => {
    await render(<PracticeSession cards={cards} />)

    expect(cardText()).toHaveTextContent('hablar')
    expect(screen.getByTestId('practice-card-side')).toHaveTextContent('Front')
    expect(screen.queryByText('to speak')).not.toBeOnTheScreen()
    expect(screen.getByTestId('practice-progress')).toHaveTextContent(
      'Card 1 of 2',
    )
  })

  it('shows the back when tapped, and the front when tapped again', async () => {
    await render(<PracticeSession cards={cards} />)

    await flip()
    expect(cardText()).toHaveTextContent('to speak')
    expect(screen.getByTestId('practice-card-side')).toHaveTextContent('Back')

    await flip()
    expect(cardText()).toHaveTextContent('hablar')
  })

  it('moves between cards, starting each one on its front', async () => {
    await render(<PracticeSession cards={cards} />)
    expect(screen.getByTestId('practice-previous-button')).toBeDisabled()

    await flip()
    await next()
    expect(cardText()).toHaveTextContent('comer')
    expect(screen.getByTestId('practice-progress')).toHaveTextContent(
      'Card 2 of 2',
    )

    await flip()
    await previous()
    expect(cardText()).toHaveTextContent('hablar')
  })

  it('finishes after the last card and can start over', async () => {
    const onDone = jest.fn()
    await render(<PracticeSession cards={cards} onDone={onDone} />)

    await next()
    expect(screen.getByTestId('practice-next-button')).toHaveTextContent(
      'Finish',
    )
    await next()

    expect(screen.getByTestId('practice-finished')).toHaveTextContent(
      'You went through all 2 cards.',
      { exact: false },
    )
    await fireEvent.press(screen.getByTestId('practice-done-button'))
    expect(onDone).toHaveBeenCalledTimes(1)

    await fireEvent.press(screen.getByTestId('practice-restart-button'))
    expect(cardText()).toHaveTextContent('hablar')
  })

  it('says so when the deck has no cards', async () => {
    await render(<PracticeSession cards={[]} />)

    expect(screen.getByTestId('practice-empty')).toBeOnTheScreen()
    expect(screen.queryByTestId('practice-card')).not.toBeOnTheScreen()
  })
})
