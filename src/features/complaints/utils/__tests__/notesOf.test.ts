import { describe, expect, it } from 'vitest'

import type { TimelineEntry } from '../../services/complaintsApi'
import { notesOf } from '../notesOf'

const entry = (kind: string, description: string): TimelineEntry => ({
  kind,
  description,
  occurredAt: '2026-12-18T13:42:00.000Z',
})

describe('notesOf', () => {
  it("should keep the team's notes, alone and with a status change, newest first", () => {
    const timeline = [
      entry('statusNote', 'Encaminhado à regulação.'),
      entry('citizenMessage', 'Oi, alguma novidade?'),
      entry('internalNote', 'Liguei para a UBS.'),
      entry('statusChange', 'Caso em andamento'),
    ]

    expect(notesOf(timeline).map(note => note.description)).toEqual([
      'Liguei para a UBS.',
      'Encaminhado à regulação.',
    ])
  })

  it('should leave the timeline as it came', () => {
    const timeline = [entry('internalNote', 'a'), entry('internalNote', 'b')]

    notesOf(timeline)

    expect(timeline.map(note => note.description)).toEqual(['a', 'b'])
  })
})
