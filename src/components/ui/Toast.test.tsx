import { act, render, screen } from '@testing-library/react-native'
import { NativeModules } from 'react-native'

import { Toast } from './Toast'

/**
 * The fades use the native driver. React Native's Jest mock of the native
 * animated module ends each native animation after one 16ms frame, but
 * `resetMocks` in jest.config.js wipes that before every test: put it back.
 * So in tests only `duration` takes real time; the fades together take ~32ms.
 */
const FADES_MS = 32

beforeEach(() => {
  jest
    .mocked(NativeModules.NativeAnimatedModule.startAnimatingNode)
    .mockImplementation(
      (
        _id: number,
        _node: number,
        _config: object,
        end: (result: { finished: boolean }) => void,
      ) => setTimeout(() => end({ finished: true }), 16),
    )
})

const toast = () => screen.queryByTestId('toast')

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms)
  })
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

describe('Toast', () => {
  it('renders nothing without a message', async () => {
    await render(<Toast onHide={jest.fn()} testID="toast" />)

    expect(toast()).toBeNull()
  })

  it('renders nothing for an empty message', async () => {
    await render(<Toast message="" onHide={jest.fn()} testID="toast" />)

    expect(toast()).toBeNull()
  })

  it('shows the message as an alert', async () => {
    await render(
      <Toast message="Card created" onHide={jest.fn()} testID="toast" />,
    )

    expect(toast()).toHaveTextContent('Card created')
    expect(toast()).toHaveProp('accessibilityRole', 'alert')
    expect(toast()).toHaveProp('accessibilityLiveRegion', 'polite')
  })

  it('calls onHide once it has faded in, waited and faded out', async () => {
    const onHide = jest.fn()
    await render(<Toast message="Card created" onHide={onHide} testID="toast" />)

    await advance(2000 - 50)
    expect(onHide).not.toHaveBeenCalled()

    await advance(FADES_MS + 100)
    expect(onHide).toHaveBeenCalledTimes(1)
  })

  it('stays up for a custom duration', async () => {
    const onHide = jest.fn()
    await render(
      <Toast message="Card created" duration={5000} onHide={onHide} />,
    )

    await advance(5000 - 50)
    expect(onHide).not.toHaveBeenCalled()

    await advance(FADES_MS + 100)
    expect(onHide).toHaveBeenCalledTimes(1)
  })

  it('calls the latest onHide when it changes while showing', async () => {
    const first = jest.fn()
    const second = jest.fn()
    const { rerender } = await render(
      <Toast message="Card created" onHide={first} />,
    )

    await advance(1000)
    await rerender(<Toast message="Card created" onHide={second} />)
    await advance(1000 + FADES_MS + 100)

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('keeps its timing when only onHide changes', async () => {
    const onHide = jest.fn()
    const { rerender } = await render(
      <Toast message="Card created" onHide={onHide} />,
    )

    // Swapping onHide must not restart the 2s wait.
    await advance(1500)
    await rerender(<Toast message="Card created" onHide={() => onHide()} />)
    await advance(500 + FADES_MS + 100)

    expect(onHide).toHaveBeenCalledTimes(1)
  })

  it('starts over when the message changes', async () => {
    const onHide = jest.fn()
    const { rerender } = await render(
      <Toast message="Card created" onHide={onHide} testID="toast" />,
    )

    await advance(1500)
    await rerender(
      <Toast message="Deck created" onHide={onHide} testID="toast" />,
    )
    expect(toast()).toHaveTextContent('Deck created')

    // Past when the first message would have hidden, but not the second.
    await advance(1500)
    expect(onHide).not.toHaveBeenCalled()

    await advance(500 + FADES_MS + 100)
    expect(onHide).toHaveBeenCalledTimes(1)
  })

  it('hides at once, without calling onHide, when the message is cleared', async () => {
    const onHide = jest.fn()
    const { rerender } = await render(
      <Toast message="Card created" onHide={onHide} testID="toast" />,
    )

    await rerender(<Toast onHide={onHide} testID="toast" />)
    expect(toast()).toBeNull()

    await advance(5000)
    expect(onHide).not.toHaveBeenCalled()
  })

  it('does not call onHide after unmounting', async () => {
    const onHide = jest.fn()
    const { unmount } = await render(
      <Toast message="Card created" onHide={onHide} />,
    )

    await advance(1000)
    await unmount()
    await advance(5000)

    expect(onHide).not.toHaveBeenCalled()
  })
})
