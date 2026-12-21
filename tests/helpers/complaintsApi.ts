import type { Page } from '@playwright/test'

import { E2E_API_URL } from './publicBoardApi'

const curated = (title: string, city = 'Varginha') => ({
  title,
  city,
  state: 'MG',
})

/** One case per kind the list has to show: raw and classified, read and unread, with and without
 * an assignee, a name kept from the manager. */
export const COMPLAINTS = [
  {
    id: 'cmp_open',
    status: 'open',
    receivedAt: '2026-12-18T13:42:00Z',
    contactName: 'Maria Aparecida',
    rawMessage: 'Fui na UBS do Centro três vezes e não tem médico',
    informedLocation: { city: 'Varginha', state: 'MG' },
    isUnread: true,
  },
  {
    id: 'cmp_review',
    status: 'inReview',
    receivedAt: '2026-12-17T19:20:00Z',
    contactName: 'Ana Paula',
    assignedTo: 'usr_ana',
    assignedToName: 'Ana Souza',
    curatedData: curated('Falta de pediatra na UBS Jardim Andere'),
  },
  {
    id: 'cmp_review_anon',
    status: 'inReview',
    receivedAt: '2026-12-16T15:48:00Z',
    contactName: 'José R.',
    isAnonymous: true,
    curatedData: curated('Ambulância não atendeu chamado', 'Três Corações'),
  },
  {
    id: 'cmp_resolved',
    status: 'resolved',
    receivedAt: '2026-12-10T10:00:00Z',
    contactName: 'Fernanda Costa',
    assignedTo: 'usr_lu',
    assignedToName: 'Luana Prado',
    curatedData: curated('Agendamento pelo telefone não funcionava'),
  },
  {
    id: 'cmp_unresolved',
    status: 'unresolved',
    receivedAt: '2026-12-08T16:30:00Z',
    contactName: 'Paulo Mendes',
    curatedData: curated('Fila para cirurgia de catarata sem previsão'),
  },
]

/** What the manager gets of a case (docs/API.md, 6.1): no contact, no raw message. */
const forManager = ({
  id,
  status,
  receivedAt,
  assignedTo,
  curatedData,
}: (typeof COMPLAINTS)[number]) => ({
  id,
  status,
  receivedAt,
  assignedTo,
  curatedData,
})

/**
 * Answers GET /api/complaints with the cases in the statuses asked for. `pageSize` splits them
 * into cursor pages, to exercise "Carregar mais". Returns the queries the screen sent.
 */
export const mockComplaintsList = async (
  page: Page,
  {
    asManager = false,
    pageSize = Infinity,
  }: { asManager?: boolean; pageSize?: number } = {}
) => {
  const asked: string[] = []
  await page.route(
    url =>
      url.href.startsWith(E2E_API_URL) && url.pathname === '/api/complaints',
    route => {
      const url = new URL(route.request().url())
      asked.push(url.search)
      const statuses = url.searchParams.getAll('status')
      const start = Number(url.searchParams.get('cursor') ?? 0)
      const matching = COMPLAINTS.filter(c => statuses.includes(c.status))
      const end = start + pageSize
      return route.fulfill({
        json: {
          complaints: matching
            .slice(start, end)
            .map(c => (asManager ? forManager(c) : c)),
          nextCursor: end < matching.length ? String(end) : undefined,
        },
      })
    }
  )
  return asked
}

const TIMELINE = [
  {
    kind: 'statusChange',
    description: 'Reclamação aprovada e publicada após moderação',
    occurredAt: '2026-12-17T20:10:00Z',
  },
  {
    kind: 'statusNote',
    description: 'A família segue sem atendimento. Pedimos prioridade.',
    occurredAt: '2026-12-19T13:05:00Z',
  },
]

/** Answers GET /api/complaints/:id (docs/API.md, 6.2); a case not in COMPLAINTS gets a 404. */
export const mockComplaintDetail = (
  page: Page,
  { asManager = false }: { asManager?: boolean } = {}
) =>
  page.route(
    url =>
      url.href.startsWith(E2E_API_URL) &&
      /^\/api\/complaints\/cmp_\w+$/.test(url.pathname),
    route => {
      const id = new URL(route.request().url()).pathname.split('/').pop()
      const found = COMPLAINTS.find(complaint => complaint.id === id)
      if (!found) {
        return route.fulfill({
          status: 404,
          json: { statusCode: 404, code: 'COMPLAINT_NOT_FOUND', message: 'x' },
        })
      }
      const curatedData = found.curatedData && {
        ...found.curatedData,
        description: 'A unidade está sem pediatra há três semanas.',
        category: 'Falta de profissional',
        occurrencePlace: 'UBS Jardim Andere',
      }
      const team = {
        rawMessage: 'meu filho precisa de pediatra e nao tem',
        phone: '5535999990000',
        informedLocation: { city: 'Varginha', state: 'MG' },
        ...found,
      }
      return route.fulfill({
        json: {
          ...(asManager ? forManager(found) : team),
          curatedData,
          timeline: TIMELINE,
        },
      })
    }
  )
