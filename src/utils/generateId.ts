/** A unique id: a UUID where the runtime has one, otherwise a time-plus-random string. */
export function generateId(): string {
  const uuid = globalThis.crypto?.randomUUID?.()
  if (uuid) return uuid
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
