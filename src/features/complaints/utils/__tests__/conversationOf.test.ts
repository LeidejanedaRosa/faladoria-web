import { buildComplaintDetail } from '@/test/fixtures/complaints'

import { describe, expect, it } from 'vitest'

import { conversationOf } from '../conversationOf'

describe('conversationOf', () => {
  it('starts with the complaint itself, as the first message from the person', () => {
    expect(conversationOf(buildComplaintDetail())).toEqual([
      {
        kind: 'person',
        text: 'meu filho precisa de pediatra',
        at: '2026-12-17T19:20:00.000Z',
      },
    ])
  })

  it('keeps only what went over WhatsApp, in the order it happened', () => {
    const entries = conversationOf(
      buildComplaintDetail({
        timeline: [
          {
            kind: 'statusChange',
            description: 'Publicada',
            occurredAt: '2026-12-18T10:00:00Z',
          },
          {
            kind: 'outboundMessage',
            description: 'Recebemos',
            occurredAt: '2026-12-18T11:00:00Z',
            authorName: 'Ana Souza',
          },
          {
            kind: 'internalNote',
            description: 'Ligar para a UBS',
            occurredAt: '2026-12-18T11:30:00Z',
            authorName: 'Ana Souza',
          },
          {
            kind: 'citizenMessage',
            description: 'obrigada',
            occurredAt: '2026-12-18T12:00:00Z',
          },
          {
            kind: 'citizenAttachment',
            description: 'foto',
            occurredAt: '2026-12-18T12:01:00Z',
            attachment: { id: 'att_1', mediaType: 'image' },
          },
          {
            kind: 'reengagementInvite',
            description: 'Convite',
            occurredAt: '2026-12-20T12:00:00Z',
            authorName: 'Carla Dias',
          },
          {
            kind: 'assignment',
            description: 'Caso assumido',
            occurredAt: '2026-12-20T13:00:00Z',
          },
        ],
      })
    )

    expect(entries.map(entry => entry.kind)).toEqual([
      'person',
      'team',
      'person',
      'attachment',
      'invite',
    ])
    expect(entries[1]).toEqual({
      kind: 'team',
      text: 'Recebemos',
      at: '2026-12-18T11:00:00Z',
      author: 'Ana Souza',
    })
    expect(entries[3]).toEqual({
      kind: 'attachment',
      at: '2026-12-18T12:01:00Z',
      attachment: { id: 'att_1', mediaType: 'image' },
    })
    expect(entries[4]).toEqual({
      kind: 'invite',
      at: '2026-12-20T12:00:00Z',
      author: 'Carla Dias',
    })
  })

  it('has no first message when the API sends none (the manager’s view)', () => {
    expect(
      conversationOf(buildComplaintDetail({ rawMessage: undefined }))
    ).toEqual([])
  })
})
