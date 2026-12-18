import type { ComplaintSummary } from '@features/complaints/services/complaintsApi'

export const buildComplaint = (
  overrides: Partial<ComplaintSummary> = {}
): ComplaintSummary => ({
  id: 'cmp_1',
  status: 'inReview',
  receivedAt: '2026-12-17T19:20:00.000Z',
  contactName: 'Maria Aparecida',
  curatedData: {
    title: 'Falta de pediatra na UBS',
    city: 'Varginha',
    state: 'MG',
  },
  ...overrides,
})

/** A case as it arrives, before the team classifies it: only the person's own words and place. */
export const buildRawComplaint = (
  overrides: Partial<ComplaintSummary> = {}
): ComplaintSummary =>
  buildComplaint({
    status: 'open',
    curatedData: undefined,
    rawMessage: 'Não tem médico no posto',
    informedLocation: { city: 'Alfenas', state: 'MG' },
    ...overrides,
  })
