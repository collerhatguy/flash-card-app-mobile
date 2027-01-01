import { generateId } from './generateId'

describe('generateId', () => {
  it('uses crypto.randomUUID when it is available', () => {
    jest
      .spyOn(globalThis.crypto, 'randomUUID')
      .mockReturnValue('11111111-2222-3333-4444-555555555555')

    expect(generateId()).toBe('11111111-2222-3333-4444-555555555555')
  })

  it('falls back to a time-plus-random id without crypto', () => {
    jest.replaceProperty(globalThis, 'crypto', undefined as never)

    expect(generateId()).toMatch(/^[a-z0-9]+-[a-z0-9]+$/)
  })

  it('returns a different id each call', () => {
    const ids = new Set(Array.from({ length: 100 }, generateId))
    expect(ids.size).toBe(100)
  })
})
