import { act, renderHook } from '@testing-library/react-native'

import type { Result } from '@/types/result'
import { fail, ok } from '@/utils/result'

import { useAsync } from './useAsync'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(r => (resolve = r))
  return { promise, resolve }
}

describe('useAsync', () => {
  it('starts idle with no error', async () => {
    const { result } = await renderHook(() => useAsync(async () => ok()))

    expect(result.current.isRunning).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('passes arguments through and returns the result', async () => {
    const callback = jest.fn(async (a: number, b: number) => ok(a + b))
    const { result } = await renderHook(() => useAsync(callback))

    let returned: Result<number> | undefined
    await act(async () => {
      returned = await result.current.run(2, 3)
    })

    expect(callback).toHaveBeenCalledWith(2, 3)
    expect(returned).toEqual(ok(5))
  })

  it('is running until the callback settles', async () => {
    const pending = deferred<Result>()
    const { result } = await renderHook(() => useAsync(() => pending.promise))

    let call: Promise<Result> | undefined
    await act(async () => {
      call = result.current.run()
    })
    expect(result.current.isRunning).toBe(true)

    await act(async () => {
      pending.resolve(ok())
      await call
    })
    expect(result.current.isRunning).toBe(false)
  })

  it('records the message of a Failure', async () => {
    const { result } = await renderHook(() =>
      useAsync(async () => fail('Storage unavailable')),
    )

    await act(async () => {
      await result.current.run()
    })

    expect(result.current.error).toBe('Storage unavailable')
    expect(result.current.isRunning).toBe(false)
  })

  it('turns a thrown error into a Failure', async () => {
    const { result } = await renderHook(() =>
      useAsync(async (): Promise<Result> => {
        throw new Error('Network down')
      }),
    )

    let returned: Result | undefined
    await act(async () => {
      returned = await result.current.run()
    })

    expect(returned).toEqual(fail('Network down'))
    expect(result.current.error).toBe('Network down')
  })

  it('clears the error on the next run and on clearError', async () => {
    let outcome: Result = fail('First try failed')
    const { result } = await renderHook(() => useAsync(async () => outcome))

    await act(async () => {
      await result.current.run()
    })
    expect(result.current.error).toBe('First try failed')

    await act(async () => {
      result.current.clearError()
    })
    expect(result.current.error).toBeUndefined()

    await act(async () => {
      await result.current.run()
    })
    outcome = ok()
    await act(async () => {
      await result.current.run()
    })
    expect(result.current.error).toBeUndefined()
  })

  it('keeps only the latest call outcome', async () => {
    const first = deferred<Result>()
    const second = deferred<Result>()
    const callback = jest
      .fn<Promise<Result>, []>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    const { result } = await renderHook(() => useAsync(callback))

    let calls: Promise<Result>[] = []
    await act(async () => {
      calls = [result.current.run(), result.current.run()]
    })
    await act(async () => {
      second.resolve(ok())
      await calls[1]
    })
    await act(async () => {
      first.resolve(fail('Stale failure'))
      await calls[0]
    })

    expect(result.current.error).toBeUndefined()
    expect(result.current.isRunning).toBe(false)
  })

  it('keeps the same run between renders and calls the latest callback', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: number }) => useAsync(async () => ok(value)),
      { initialProps: { value: 1 } },
    )
    const { run } = result.current

    await rerender({ value: 2 })

    expect(result.current.run).toBe(run)
    let returned: Result<number> | undefined
    await act(async () => {
      returned = await result.current.run()
    })
    expect(returned).toEqual(ok(2))
  })
})
