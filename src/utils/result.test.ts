import { fail, failFromError, ok } from './result'

describe('ok', () => {
  it('wraps a payload in a success', () => {
    expect(ok({ id: '1' })).toEqual({ success: true, payload: { id: '1' } })
  })

  it('makes a success with no payload', () => {
    expect(ok()).toEqual({ success: true, payload: undefined })
  })
})

describe('fail', () => {
  it('makes a failure with a message', () => {
    expect(fail('Nope')).toEqual({ success: false, message: 'Nope' })
  })
})

describe('failFromError', () => {
  it("uses an Error's message", () => {
    expect(failFromError(new Error('Disk full'), 'Fallback')).toEqual({
      success: false,
      message: 'Disk full',
    })
  })

  it('uses the fallback for an Error with no message', () => {
    expect(failFromError(new Error(''), 'Fallback').message).toBe('Fallback')
  })

  it('uses the fallback for a non-Error value', () => {
    expect(failFromError('oops', 'Fallback').message).toBe('Fallback')
  })
})
