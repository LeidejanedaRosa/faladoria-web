import type { AttachmentRef, ComplaintDetail } from '../services/complaintsApi'

export type ConversationEntry =
  | { kind: 'person' | 'team'; text: string; at: string; author?: string }
  | { kind: 'attachment'; at: string; attachment?: AttachmentRef }
  | { kind: 'invite'; at: string; author?: string }

/**
 * What went between the person and the team on WhatsApp, oldest first. The complaint itself is
 * the first message: the timeline only holds what came after it.
 */
export const conversationOf = (complaint: ComplaintDetail) => {
  const entries: ConversationEntry[] = complaint.rawMessage
    ? [
        {
          kind: 'person',
          text: complaint.rawMessage,
          at: complaint.receivedAt,
        },
      ]
    : []

  for (const {
    kind,
    description,
    occurredAt,
    authorName,
    attachment,
  } of complaint.timeline) {
    if (kind === 'citizenMessage') {
      entries.push({ kind: 'person', text: description, at: occurredAt })
    } else if (kind === 'outboundMessage') {
      entries.push({
        kind: 'team',
        text: description,
        at: occurredAt,
        author: authorName,
      })
    } else if (kind === 'citizenAttachment') {
      entries.push({ kind: 'attachment', at: occurredAt, attachment })
    } else if (kind === 'reengagementInvite') {
      entries.push({ kind: 'invite', at: occurredAt, author: authorName })
    }
  }
  return entries
}
