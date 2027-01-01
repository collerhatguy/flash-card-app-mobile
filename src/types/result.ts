export interface Success<T> {
  success: true
  payload: T
}

export interface Failure {
  success: false
  /** What went wrong. */
  message: string
}

/** Outcome of an operation: check `success` before reading `payload` or `message`. */
export type Result<T = void> = Success<T> | Failure
