import { describe, expect, it } from 'vitest'

import { isSameDraft } from '../isSameDraft'

describe('isSameDraft', () => {
  it('is true while every field still holds what was sent', () => {
    expect(
      isSameDraft({ name: 'UBS', type: 'ubs' }, { name: 'UBS', type: 'ubs' })
    ).toBe(true)
  })

  it('is false once any field changed after sending', () => {
    expect(
      isSameDraft({ name: 'UBS', type: 'ubs' }, { name: 'UBS', type: 'upa' })
    ).toBe(false)
  })

  it('counts spaces typed after sending as a change, since the sent value was trimmed later', () => {
    expect(isSameDraft({ name: 'UBS' }, { name: 'UBS ' })).toBe(false)
  })
})
