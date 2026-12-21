import type {
  ComplaintDetail,
  ComplaintSummary,
} from '@features/complaints/services/complaintsApi'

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

/** A classified case as the team opens it. */
export const buildComplaintDetail = (
  overrides: Partial<ComplaintDetail> = {}
): ComplaintDetail => ({
  id: 'cmp_1',
  status: 'inReview',
  receivedAt: '2026-12-17T19:20:00.000Z',
  contactName: 'Maria Aparecida',
  phone: '5535999990000',
  isAnonymous: false,
  rawMessage: 'meu filho precisa de pediatra',
  informedLocation: { city: 'Alfenas', state: 'MG' },
  curatedData: {
    title: 'Falta de pediatra na UBS',
    description: 'A unidade está sem pediatra há três semanas.',
    city: 'Varginha',
    state: 'MG',
    category: 'Falta de profissional',
    occurrencePlace: 'UBS Jardim Andere',
  },
  timeline: [],
  ...overrides,
})

/** The same case as the API sends it to a manager: no phone, message or informed city. */
export const buildManagerComplaintDetail = (
  overrides: Partial<ComplaintDetail> = {}
): ComplaintDetail =>
  buildComplaintDetail({
    contactName: undefined,
    phone: undefined,
    isAnonymous: undefined,
    rawMessage: undefined,
    informedLocation: undefined,
    ...overrides,
  })
