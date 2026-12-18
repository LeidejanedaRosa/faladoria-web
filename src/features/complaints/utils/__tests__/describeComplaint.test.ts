import { buildComplaint, buildRawComplaint } from '@/test/fixtures/complaints'

import { describe, expect, it } from 'vitest'

import { assigneeOf, placeOf, titleOf } from '../describeComplaint'

describe('titleOf', () => {
  it('uses the curated title once the team classified the case', () => {
    expect(titleOf(buildComplaint({ rawMessage: 'texto da pessoa' }))).toBe(
      'Falta de pediatra na UBS'
    )
  })

  it("quotes the person's own words while the case has no title", () => {
    expect(titleOf(buildRawComplaint())).toBe('“Não tem médico no posto”')
  })

  it('is empty when neither exists, instead of printing empty quotes', () => {
    expect(
      titleOf(buildComplaint({ curatedData: undefined, rawMessage: undefined }))
    ).toBe('')
  })
})

describe('placeOf', () => {
  it('prefers the curated city over the one the person informed', () => {
    expect(
      placeOf(
        buildComplaint({ informedLocation: { city: 'Alfenas', state: 'MG' } })
      )
    ).toBe('Varginha/MG')
  })

  it('falls back to the informed city before classification', () => {
    expect(placeOf(buildRawComplaint())).toBe('Alfenas/MG')
  })

  it('says the city was not informed when there is none', () => {
    expect(placeOf(buildRawComplaint({ informedLocation: undefined }))).toBe(
      'Não informada'
    )
  })
})

describe('assigneeOf', () => {
  it('says "Você" when the case is with the reader', () => {
    expect(
      assigneeOf(
        buildComplaint({ assignedTo: 'usr_ana', assignedToName: 'Ana Souza' }),
        'usr_ana'
      )
    ).toBe('Você')
  })

  it('names the colleague who has the case', () => {
    expect(
      assigneeOf(
        buildComplaint({ assignedTo: 'usr_lu', assignedToName: 'Luana Prado' }),
        'usr_ana'
      )
    ).toBe('Luana Prado')
  })

  it('says nobody has it yet when the case is unassigned', () => {
    expect(assigneeOf(buildComplaint(), 'usr_ana')).toBe('Ninguém ainda')
  })
})
