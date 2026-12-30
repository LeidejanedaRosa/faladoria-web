import type { TimelineEntry } from '../services/complaintsApi'

const NOTE_KINDS = ['internalNote', 'statusNote']

/** The team's notes on the case, newest first: the ones written alone and the ones that came with
 * a status change. */
export const notesOf = (timeline: readonly TimelineEntry[]) =>
  timeline.filter(entry => NOTE_KINDS.includes(entry.kind)).reverse()
