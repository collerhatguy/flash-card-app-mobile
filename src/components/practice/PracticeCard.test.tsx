import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import {
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils'

import { NEW_CARD_STATS } from '@/utils/cardStats'

import { FLIP_MS, FLY_OFF_MS, PracticeCard } from './PracticeCard'

const card = { id: 'c1', front: 'hablar', back: 'to speak', bilateral: false, ...NEW_CARD_STATS }

async function renderCard(onAnswer = jest.fn()) {
  await render(
    <GestureHandlerRootView>
      <PracticeCard card={card} onAnswer={onAnswer} />
    </GestureHandlerRootView>,
  )
  return onAnswer
}

const cardButton = () => screen.getByTestId('practice-card')
const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms)
  })

/** Drags the card sideways and lets go. */
const swipe = (translationX: number, velocityX = 0) =>
  act(() => {
    fireGestureHandler(getByGestureTestId('practice-card-pan'), [
      { translationX: 0, velocityX: 0 },
      { translationX, velocityX },
    ])
  })

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

describe('PracticeCard', () => {
  it('shows the front first', async () => {
    await renderCard()

    expect(cardButton()).toHaveAccessibleName('hablar')
    expect(cardButton()).toBeCollapsed()
  })

  it('turns over when tapped, and back again', async () => {
    await renderCard()

    await fireEvent.press(cardButton())
    expect(cardButton()).toHaveAccessibleName('to speak')
    expect(cardButton()).toBeExpanded()

    await fireEvent.press(cardButton())
    expect(cardButton()).toHaveAccessibleName('hablar')
  })

  it('animates the flip', async () => {
    await renderCard()
    const front = screen.getByTestId('practice-card-front')

    await fireEvent.press(cardButton())
    await advance(FLIP_MS / 2)
    expect(front).not.toHaveAnimatedStyle({
      transform: [{ perspective: 1000 }, { rotateY: '180deg' }],
    })

    await advance(FLIP_MS)
    expect(front).toHaveAnimatedStyle({
      transform: [{ perspective: 1000 }, { rotateY: '180deg' }],
    })
    expect(screen.getByTestId('practice-card-back')).toHaveAnimatedStyle({
      transform: [{ perspective: 1000 }, { rotateY: '360deg' }],
    })
  })

  it.each([
    ['practice-success-button', 'success'],
    ['practice-miss-button', 'miss'],
  ])('throws the card away and answers from %s', async (button, answer) => {
    const onAnswer = await renderCard()

    await fireEvent.press(screen.getByTestId(button))
    // The answer waits for the card to leave the screen.
    expect(onAnswer).not.toHaveBeenCalled()
    await advance(FLY_OFF_MS)

    expect(onAnswer).toHaveBeenCalledWith(answer)
  })

  it.each([
    [200, 'success'],
    [-200, 'miss'],
  ])('answers a swipe of %i points with %s', async (distance, answer) => {
    const onAnswer = await renderCard()

    await swipe(distance)
    await advance(FLY_OFF_MS)

    expect(onAnswer).toHaveBeenCalledWith(answer)
  })

  it('counts a short, quick flick', async () => {
    const onAnswer = await renderCard()

    await swipe(40, 1200)
    await advance(FLY_OFF_MS)

    expect(onAnswer).toHaveBeenCalledWith('success')
  })

  it('springs back from a short drag without answering', async () => {
    const onAnswer = await renderCard()

    await swipe(60)
    await advance(1000)

    expect(onAnswer).not.toHaveBeenCalled()
    expect(screen.getByTestId('practice-card-front')).toBeOnTheScreen()
  })

  it('answers only once', async () => {
    const onAnswer = await renderCard()

    await fireEvent.press(screen.getByTestId('practice-success-button'))
    await fireEvent.press(screen.getByTestId('practice-miss-button'))
    await swipe(-200)
    await advance(FLY_OFF_MS)

    expect(onAnswer).toHaveBeenCalledTimes(1)
    expect(onAnswer).toHaveBeenCalledWith('success')
  })
})
