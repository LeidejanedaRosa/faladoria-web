import { describe, expect, it } from 'vitest'

import { formatPhone } from '../formatPhone'

describe('formatPhone', () => {
  it.each([
    ['a mobile number', '5535999990000', '(35) 99999-0000'],
    ['a landline', '553532210000', '(35) 3221-0000'],
  ])('writes %s the way it is read in Brazil', (_, phone, expected) => {
    expect(formatPhone(phone)).toBe(expected)
  })

  it('shows a foreign number as it came, instead of cutting it wrong', () => {
    expect(formatPhone('351912345678')).toBe('351912345678')
  })
})
