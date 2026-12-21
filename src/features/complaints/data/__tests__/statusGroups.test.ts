import { describe, expect, it } from 'vitest'

import { groupsFor, STATUS_GROUPS } from '../statusGroups'

const labels = (role: Parameters<typeof groupsFor>[0]) =>
  groupsFor(role).map(group => group.label)

describe('groupsFor', () => {
  it.each(['admin', 'assistant'] as const)(
    'gives the team (%s) every folder, in the order a case moves',
    role => {
      expect(labels(role)).toEqual([
        'Em aberto',
        'Em análise',
        'Em andamento',
        'Concluídas',
        'Encerradas',
      ])
    }
  )

  it('hides from the manager what was never published', () => {
    expect(labels('manager')).toEqual([
      'Em análise',
      'Em andamento',
      'Concluídas',
    ])
  })

  it('puts every status in exactly one folder', () => {
    const statuses = STATUS_GROUPS.flatMap(group => group.statuses)

    expect(new Set(statuses).size).toBe(statuses.length)
    expect([...statuses].sort()).toEqual(
      [
        'inProgress',
        'inReview',
        'open',
        'outOfServiceArea',
        'rejected',
        'resolved',
        'unresolved',
      ].sort()
    )
  })
})
