import { useCallback, useMemo, useRef, useState } from 'react'

export type FieldValidator<T> = (state: T) => string | undefined | void

export type FormValidators<T> = { [K in keyof T]?: FieldValidator<T> }

export type FormErrors<T> = { [K in keyof T]: string | undefined }

export type UseFormResult<T> = {
  values: T
  errors: FormErrors<T>
  isValid: boolean
  handleChange: <K extends keyof T>(field: K) => (value: T[K]) => void
  setValue: <K extends keyof T>(field: K, value: T[K]) => void
  reset: () => void
}

const NO_VALIDATORS = {}

function getErrors<T extends object>(
  values: T,
  validators: FormValidators<T>,
): FormErrors<T> {
  const errors = {} as FormErrors<T>
  for (const field of Object.keys(values) as (keyof T)[]) {
    errors[field] = validators[field]?.(values) || undefined
  }
  return errors
}

/**
 * Holds a form's state and reports which fields are invalid.
 *
 * @param initialState The state the form starts in, and returns to on `reset`.
 * @param validate Validators keyed by field. A field without one is always valid.
 */
export function useForm<T extends object>(
  initialState: T,
  validate: FormValidators<T> = NO_VALIDATORS,
): UseFormResult<T> {
  const initial = useRef(initialState)
  const [values, setValues] = useState<T>(initialState)

  const setValue = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    setValues(prev => ({ ...prev, [field]: value }))
  }, [])

  const handleChange = useCallback(
    <K extends keyof T>(field: K) =>
      (value: T[K]) =>
        setValue(field, value),
    [setValue],
  )

  const reset = useCallback(() => setValues(initial.current), [])

  const { errors, isValid } = useMemo(() => {
    const errors = getErrors(values, validate)
    const isValid = Object.values(errors).every(error => error === undefined)
    return { errors, isValid }
  }, [values, validate])

  return { values, errors, isValid, handleChange, setValue, reset }
}
