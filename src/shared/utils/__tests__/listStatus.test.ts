import { describe, expect, it } from 'vitest'

import { listStatusOf, searchWithStatus } from '../listStatus'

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

describe('searchWithStatus', () => {
  const cityParams = () => new URLSearchParams('estado=MG&cidade=Varginha')

  it('opens the removed list without losing the rest of the address', () => {
    expect(searchWithStatus(cityParams(), 'removed')).toBe(
      '?estado=MG&cidade=Varginha&situacao=removidas'
    )
  })

  it('goes back to the list in force by dropping only the status', () => {
    const params = new URLSearchParams(
      'estado=MG&cidade=Varginha&situacao=removidas'
    )
    expect(searchWithStatus(params, 'active')).toBe(
      '?estado=MG&cidade=Varginha'
    )
  })

  it('leaves an empty address for the list in force when nothing else is in it', () => {
    expect(
      searchWithStatus(new URLSearchParams('situacao=removidas'), 'active')
    ).toBe('')
  })

  it('does not change the address it was given', () => {
    const params = cityParams()
    searchWithStatus(params, 'removed')
    expect(params.toString()).toBe('estado=MG&cidade=Varginha')
  })
})
