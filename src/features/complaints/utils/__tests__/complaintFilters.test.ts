import { describe, expect, it } from 'vitest'

import {
  activeFilterCount,
  listFilterOf,
  MINE,
  placesOf,
  UNASSIGNED,
  validFilters,
} from '../complaintFilters'

const PLACES = placesOf([
  { city: 'Varginha', state: 'MG' },
  { city: 'Campinas', state: 'SP' },
  { city: 'Alfenas', state: 'MG' },
])
const ASSIGNEES = [MINE, UNASSIGNED, 'usr_ana']

describe('placesOf', () => {
  it('groups the cities by state, both sorted as a person reads them', () => {
    expect([...PLACES]).toEqual([
      ['MG', ['Alfenas', 'Varginha']],
      ['SP', ['Campinas']],
    ])
  })

  it('lists a city once even when it comes twice', () => {
    const places = placesOf([
      { city: 'Varginha', state: 'MG' },
      { city: 'Varginha', state: 'MG' },
    ])

    expect(places.get('MG')).toEqual(['Varginha'])
  })
})

describe('validFilters', () => {
  it('keeps what the screen offers', () => {
    const filters = { state: 'MG', city: 'Varginha', assignee: 'usr_ana' }

    expect(validFilters(filters, PLACES, ASSIGNEES)).toEqual(filters)
  })

  it('drops a state the list does not hold, and its city with it', () => {
    expect(
      validFilters(
        { state: 'RJ', city: 'Niterói', assignee: '' },
        PLACES,
        ASSIGNEES
      )
    ).toEqual({ state: '', city: '', assignee: '' })
  })

  it('drops a city of another state, but keeps the state', () => {
    expect(
      validFilters(
        { state: 'SP', city: 'Varginha', assignee: '' },
        PLACES,
        ASSIGNEES
      )
    ).toEqual({ state: 'SP', city: '', assignee: '' })
  })

  it('drops a person who is not among the choices', () => {
    expect(
      validFilters(
        { state: '', city: '', assignee: 'usr_gone' },
        PLACES,
        ASSIGNEES
      )
    ).toEqual({ state: '', city: '', assignee: '' })
  })

  it('keeps the address as it is while the choices load, so the list does not flash', () => {
    const filters = { state: 'MG', city: 'Varginha', assignee: 'usr_ana' }

    expect(validFilters(filters, undefined, undefined)).toEqual(filters)
  })

  it('drops any person for a role with no "Responsável" filter', () => {
    expect(
      validFilters({ state: '', city: '', assignee: MINE }, PLACES, [])
    ).toEqual({ state: '', city: '', assignee: '' })
  })
})

describe('listFilterOf', () => {
  it('asks for one person by id', () => {
    expect(
      listFilterOf({ state: 'MG', city: 'Varginha', assignee: 'usr_ana' })
    ).toEqual({
      state: 'MG',
      city: 'Varginha',
      assignedTo: 'usr_ana',
      assignment: undefined,
    })
  })

  it.each([
    [MINE, 'mine'],
    [UNASSIGNED, 'unassigned'],
  ])(
    'turns %s into assignment=%s, never into a person id',
    (assignee, assignment) => {
      expect(listFilterOf({ state: '', city: '', assignee })).toEqual({
        state: undefined,
        city: undefined,
        assignment,
        assignedTo: undefined,
      })
    }
  )

  it('never sends a city without its state: the API would answer 400', () => {
    expect(
      listFilterOf({ state: '', city: 'Varginha', assignee: '' }).city
    ).toBeUndefined()
  })
})

describe('activeFilterCount', () => {
  it('counts the place once, whether a state or one city in it', () => {
    expect(activeFilterCount({ state: 'MG', city: '', assignee: '' })).toBe(1)
    expect(
      activeFilterCount({ state: 'MG', city: 'Varginha', assignee: '' })
    ).toBe(1)
    expect(
      activeFilterCount({ state: 'MG', city: 'Varginha', assignee: MINE })
    ).toBe(2)
    expect(activeFilterCount({ state: '', city: '', assignee: '' })).toBe(0)
  })
})
