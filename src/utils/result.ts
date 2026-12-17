import type { Failure, Success } from '@/types/result'

export function ok(): Success<void>
export function ok<T>(payload: T): Success<T>
export function ok<T>(payload?: T): Success<T | undefined> {
  return { success: true, payload }
}

export function fail(message: string): Failure {
  return { success: false, message }
}

/** A Failure from a caught value, using its message when it is an Error. */
export function failFromError(error: unknown, fallback: string): Failure {
  return fail(error instanceof Error && error.message ? error.message : fallback)
}
