import { describe, expect, it } from 'vitest'

import { listStatusOf } from '../listStatus'

describe('listStatusOf', () => {
  it('opens the removed list only for ?situacao=removidas', () => {
    expect(listStatusOf(new URLSearchParams('situacao=removidas'))).toBe(
      'removed'
    )
  })

  it('opens the list in force for no value or any other value', () => {
    expect(listStatusOf(new URLSearchParams())).toBe('active')
    expect(listStatusOf(new URLSearchParams('situacao=ativas'))).toBe('active')
  })
})
