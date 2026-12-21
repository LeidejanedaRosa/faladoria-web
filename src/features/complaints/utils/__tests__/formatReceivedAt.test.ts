import { describe, expect, it } from 'vitest'

import { formatReceivedAt } from '../formatReceivedAt'

describe('formatReceivedAt', () => {
  it('shows day, month and time in Brasília time', () => {
    expect(formatReceivedAt('2026-12-17T19:20:00.000Z')).toBe('17/12, 16:20')
  })

  it('moves a late-night UTC time back to the Brazilian day', () => {
    expect(formatReceivedAt('2026-12-18T01:30:00.000Z')).toBe('17/12, 22:30')
  })
})
