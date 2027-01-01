import type { Card } from '@/types/deck'

/** Two cards match if their sides do, ignoring case and surrounding spaces. */
export const cardKey = ({ front, back }: Pick<Card, 'front' | 'back'>) =>
  JSON.stringify([front.trim().toLowerCase(), back.trim().toLowerCase()])
