import { useCallback, useLayoutEffect, useRef, useState } from 'react'

import type { Result } from '@/types/result'
import { failFromError } from '@/utils/result'

export type AsyncCallback<Args extends unknown[], T> = (
  ...args: Args
) => Promise<Result<T>>

export type UseAsyncResult<Args extends unknown[], T> = {
  run: AsyncCallback<Args, T>
  isRunning: boolean
  error?: string
  clearError: () => void
}

export function useAsync<Args extends unknown[], T>(
  callback: AsyncCallback<Args, T>,
): UseAsyncResult<Args, T> {
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string>()

  const callbackRef = useRef(callback)
  useLayoutEffect(() => {
    callbackRef.current = callback
  })

  // Only the latest call updates state, so an older call finishing late can't
  // overwrite a newer one's outcome.
  const latestCall = useRef(0)

  const run = useCallback(async (...args: Args): Promise<Result<T>> => {
    const call = ++latestCall.current
    setIsRunning(true)
    setError(undefined)

    let result: Result<T>
    try {
      result = await callbackRef.current(...args)
    } catch (e) {
      result = failFromError(e, 'Something went wrong')
    }

    if (call === latestCall.current) {
      setIsRunning(false)
      setError(result.success ? undefined : result.message)
    }
    return result
  }, [])

  const clearError = useCallback(() => setError(undefined), [])

  return { run, isRunning, error, clearError }
}
