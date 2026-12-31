import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import type { Card } from '@/types/deck'
import { NEW_CARD_STATS } from '@/utils/cardStats'

import { FLY_OFF_MS } from './PracticeCard'
import { PracticeSession } from './PracticeSession'

const cards: Card[] = [
  { id: 'c1', front: 'hablar', back: 'to speak', bilateral: false, ...NEW_CARD_STATS },
  { id: 'c2', front: 'comer', back: 'to eat', bilateral: false, ...NEW_CARD_STATS },
]

async function renderSession(
  sessionCards: Card[],
  onDone?: () => void,
  onAnswer?: jest.Mock,
) {
  await render(
    <GestureHandlerRootView>
      <PracticeSession
        cards={sessionCards}
        onDone={onDone}
        onAnswer={onAnswer}
      />
    </GestureHandlerRootView>,
  )
}

const cardButton = () => screen.getByTestId('practice-card')
const progress = () => screen.getByTestId('practice-progress')

/** Answers the current card with its button and waits for it to leave. */
async function answer(result: 'success' | 'miss') {
  await fireEvent.press(screen.getByTestId(`practice-${result}-button`))
  await act(() => {
    jest.advanceTimersByTime(FLY_OFF_MS)
  })
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('PracticeSession', () => {
  it('starts with the front of the first card', async () => {
    await renderSession(cards)

    expect(cardButton()).toHaveAccessibleName('hablar')
    expect(progress()).toHaveTextContent('Card 1 of 2')
  })

  it('starts with the card that scores worst', async () => {
    await renderSession([
      { ...cards[0], correctCount: 3 },
      { ...cards[1], incorrectCount: 2 },
    ])

    expect(cardButton()).toHaveAccessibleName('comer')
    await answer('success')
    expect(cardButton()).toHaveAccessibleName('hablar')
  })

  it('can show a bilateral card back first', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0)
    const onAnswer = jest.fn()
    const bilateral = { ...cards[0], bilateral: true }
    await renderSession([bilateral, cards[1]], undefined, onAnswer)

    expect(cardButton()).toHaveAccessibleName('to speak')
    await fireEvent.press(cardButton())
    expect(cardButton()).toHaveAccessibleName('hablar')

    // The card itself is reported, not the reversed copy.
    await answer('success')
    expect(onAnswer).toHaveBeenCalledWith(bilateral, 'success')
    // Other cards always start with the front.
    expect(cardButton()).toHaveAccessibleName('comer')
  })

  it('can also show a bilateral card front first', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.9)
    await renderSession([{ ...cards[0], bilateral: true }])

    expect(cardButton()).toHaveAccessibleName('hablar')
  })

  it('shows the back when the card is tapped', async () => {
    await renderSession(cards)

    await fireEvent.press(cardButton())

    expect(cardButton()).toHaveAccessibleName('to speak')
  })

  it('moves to the next card, face up, after an answer', async () => {
    await renderSession(cards)
    await fireEvent.press(cardButton())

    await answer('success')

    expect(cardButton()).toHaveAccessibleName('comer')
    expect(progress()).toHaveTextContent('Card 2 of 2')
  })

  it('reports each card with its answer', async () => {
    const onAnswer = jest.fn()
    await renderSession(cards, undefined, onAnswer)

    await answer('success')
    await answer('miss')

    expect(onAnswer.mock.calls).toEqual([
      [cards[0], 'success'],
      [cards[1], 'miss'],
    ])
  })

  it('gives the score and practices the missed cards again', async () => {
    await renderSession(cards)

    await answer('miss')
    await answer('success')

    expect(screen.getByTestId('practice-score')).toHaveTextContent(
      'You got 1 of 2 cards right.',
    )
    await fireEvent.press(screen.getByTestId('practice-missed-button'))

    expect(cardButton()).toHaveAccessibleName('hablar')
    expect(progress()).toHaveTextContent('Card 1 of 1')
  })

  it('offers to start over after a perfect round', async () => {
    const onDone = jest.fn()
    await renderSession(cards, onDone)

    await answer('success')
    await answer('success')

    expect(screen.getByTestId('practice-score')).toHaveTextContent(
      'You got 2 of 2 cards right.',
    )
    expect(screen.queryByTestId('practice-missed-button')).not.toBeOnTheScreen()

    await fireEvent.press(screen.getByTestId('practice-done-button'))
    expect(onDone).toHaveBeenCalledTimes(1)

    await fireEvent.press(screen.getByTestId('practice-restart-button'))
    expect(progress()).toHaveTextContent('Card 1 of 2')
  })

  it('practices every card again after a round with misses', async () => {
    await renderSession(cards)
    await answer('miss')
    await answer('miss')

    await fireEvent.press(screen.getByTestId('practice-restart-button'))

    expect(progress()).toHaveTextContent('Card 1 of 2')
  })

  it('says so when the deck has no cards', async () => {
    await renderSession([])

    expect(screen.getByTestId('practice-empty')).toBeOnTheScreen()
    expect(screen.queryByTestId('practice-card')).not.toBeOnTheScreen()
  })
})
