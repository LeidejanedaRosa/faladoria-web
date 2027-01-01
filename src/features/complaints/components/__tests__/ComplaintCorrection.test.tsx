import { MEDICINE, WAITING } from '@/test/fixtures/categories'
import { buildComplaintDetail } from '@/test/fixtures/complaints'
import { REGIONAL, UBS_VILA_PINTO } from '@/test/fixtures/occurrencePlaces'
import { ANA, CARLA } from '@/test/fixtures/users'
import {
  apiErrorResponse,
  calledPaths,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { focusManager } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useComplaint } from '../../hooks/useComplaint'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../../services/complaintsApi'
import { ComplaintTreatment } from '../ComplaintTreatment'

const CORRECT = '/api/complaints/update-curated-data'

const ADMIN: ComplaintViewer = { id: CARLA.id, role: 'admin' }
const ASSISTANT: ComplaintViewer = { id: ANA.id, role: 'assistant' }
const MANAGER: ComplaintViewer = { id: 'usr_gil', role: 'manager' }

const CURATED = {
  title: 'Falta de pediatra na UBS',
  description: 'A unidade está sem pediatra há três semanas.',
  city: 'Varginha',
  state: 'MG',
  categoryId: MEDICINE.id,
  category: MEDICINE.name,
  occurrencePlaceId: REGIONAL.id,
  occurrencePlace: REGIONAL.name,
}
const CASE = buildComplaintDetail({
  status: 'inProgress',
  curatedData: CURATED,
})

type Handler = () => Response | Promise<Response>

/** The tab inside a drawer that reads the case from its query, as the real one. */
const Drawer = ({ viewer }: { viewer: ComplaintViewer }) => {
  const { data } = useComplaint(CASE.id)
  return data ? <ComplaintTreatment complaint={data} viewer={viewer} /> : null
}

const setUp = ({
  complaint = CASE,
  viewer = ADMIN,
  categories = [MEDICINE, WAITING],
  routes = {},
}: {
  complaint?: ComplaintDetail
  viewer?: ComplaintViewer
  categories?: (typeof MEDICINE)[]
  routes?: Record<string, Handler>
} = {}) => {
  const fetchMock = stubApi()
  const state = { complaint: { ...complaint } }
  routeApi(fetchMock, {
    [`/api/complaints/${complaint.id}`]: () => jsonResponse(state.complaint),
    '/api/users': () => jsonResponse([]),
    '/api/public/service-areas': () =>
      jsonResponse({ serviceAreas: [{ city: 'Varginha', state: 'MG' }] }),
    '/api/complaint-categories': () => jsonResponse({ categories }),
    '/api/occurrence-places': () =>
      jsonResponse({ occurrencePlaces: [REGIONAL, UBS_VILA_PINTO] }),
    [CORRECT]: () => {
      const { curatedData } = JSON.parse(
        String(fetchMock.mock.lastCall?.[1]?.body)
      ) as { curatedData: typeof CURATED }
      state.complaint.curatedData = {
        ...curatedData,
        category: [MEDICINE, WAITING].find(
          ({ id }) => id === curatedData.categoryId
        )?.name,
        occurrencePlace: [REGIONAL, UBS_VILA_PINTO].find(
          ({ id }) => id === curatedData.occurrencePlaceId
        )?.name,
      }
      return new Response(null, { status: 204 })
    },
    ...routes,
  })
  render(<Drawer viewer={viewer} />, { wrapper: createQueryWrapper() })
  return fetchMock
}

const bodiesSentTo = (fetchMock: ReturnType<typeof stubApi>, path: string) =>
  fetchMock.mock.calls
    .filter(([input]) => new URL(String(input)).pathname === path)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown)

const openButton = () =>
  screen.findByRole('button', { name: 'Corrigir a classificação' })

/** The form, once its lists arrived and put the published choices back. */
const openForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await openButton())
  const place = await screen.findByRole('combobox', { name: 'Local' })
  await within(place).findByRole('option', { name: /Hospital Regional/ })
  return place
}

const category = () => screen.getByRole('combobox', { name: 'Classificação' })
const save = () => screen.getByRole('button', { name: 'Salvar correção' })

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintCorrection', () => {
  describe('who sees it', () => {
    it('should show the admin how the case was curated', async () => {
      setUp()

      const section = await screen.findByRole('region', {
        name: 'Classificação',
      })
      expect(section).toHaveTextContent('Falta de pediatra na UBS')
      expect(section).toHaveTextContent(MEDICINE.name)
      expect(section).toHaveTextContent(REGIONAL.name)
      expect(section).toHaveTextContent('Varginha (MG)')
    })

    it.each([
      ['assistant', ASSISTANT],
      ['manager', MANAGER],
    ])('should not offer it to the %s', async (_, viewer) => {
      setUp({ viewer })

      await screen.findByRole('heading', { name: 'Mudar a situação' })
      expect(
        screen.queryByRole('button', { name: 'Corrigir a classificação' })
      ).not.toBeInTheDocument()
    })

    it('should keep it on a resolved case', async () => {
      setUp({ complaint: { ...CASE, status: 'resolved' } })

      expect(await openButton()).toBeInTheDocument()
    })
  })

  describe('correcting', () => {
    it('should open the form as published, with the focus on the title', async () => {
      const user = userEvent.setup()
      setUp()

      const place = await openForm(user)

      const title = screen.getByRole('textbox', { name: 'Título' })
      expect(title).toHaveValue(CURATED.title)
      expect(title).toHaveFocus()
      expect(screen.getByRole('textbox', { name: 'Relato' })).toHaveValue(
        CURATED.description
      )
      expect(category()).toHaveValue(MEDICINE.id)
      expect(place).toHaveValue(REGIONAL.id)
    })

    it('should send the whole curation back, and show the corrected one', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()

      await openForm(user)
      await user.selectOptions(category(), WAITING.name)
      await user.click(save())

      expect(
        await screen.findByText(/^Classificação corrigida\./)
      ).toHaveFocus()
      expect(bodiesSentTo(fetchMock, CORRECT)).toEqual([
        {
          complaintId: CASE.id,
          curatedData: {
            title: CURATED.title,
            description: CURATED.description,
            city: 'Varginha',
            state: 'MG',
            categoryId: WAITING.id,
            occurrencePlaceId: REGIONAL.id,
          },
        },
      ])
      expect(
        await screen.findByRole('region', { name: 'Classificação' })
      ).toHaveTextContent(WAITING.name)
    })

    it('should send nothing when nothing changed, and say so', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()

      await openForm(user)
      await user.click(save())

      expect(
        await screen.findByText(
          'Nada foi alterado: a classificação continua a mesma.'
        )
      ).toHaveFocus()
      expect(calledPaths(fetchMock)).not.toContain(CORRECT)
    })

    it('should not send back, untouched, a curation replaced while the form was open', async () => {
      const user = userEvent.setup()
      const path = `/api/complaints/${CASE.id}`
      let served = CASE
      const fetchMock = setUp({
        routes: { [path]: () => jsonResponse(served) },
      })

      await openForm(user)
      served = { ...CASE, curatedData: { ...CURATED, title: 'Outro título' } }
      focusManager.setFocused(false)
      focusManager.setFocused(true)
      await vi.waitFor(() =>
        expect(calledPaths(fetchMock).filter(p => p === path)).toHaveLength(2)
      )
      await user.click(save())

      expect(
        await screen.findByText(
          'Nada foi alterado: a classificação continua a mesma.'
        )
      ).toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(CORRECT)
    })

    it('should give the focus back to the button on a cancel', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()

      await openForm(user)
      await user.click(screen.getByRole('button', { name: 'Cancelar' }))

      expect(await openButton()).toHaveFocus()
      expect(calledPaths(fetchMock)).not.toContain(CORRECT)
    })

    it('should ask again for a classification that left the list, without showing a stale one', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp({ categories: [WAITING] })

      await openForm(user)
      expect(category()).toHaveValue('')
      await user.click(save())

      expect(screen.getByText('Escolha a classificação.')).toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(CORRECT)
    })

    it('should point at the field the API refused, and keep the form', async () => {
      const user = userEvent.setup()
      setUp({
        routes: {
          [CORRECT]: () => apiErrorResponse(400, 'INVALID_COMPLAINT_CATEGORY'),
        },
      })

      await openForm(user)
      await user.selectOptions(category(), WAITING.name)
      await user.click(save())

      expect(
        await screen.findByText(/Esta classificação acabou de ser removida/)
      ).toBeInTheDocument()
      expect(category()).toHaveFocus()
    })

    it('should not offer a new correction until the corrected case is shown', async () => {
      const user = userEvent.setup()
      const path = `/api/complaints/${CASE.id}`
      const corrected = {
        ...CASE,
        curatedData: { ...CURATED, title: 'Título corrigido' },
      }
      let served = CASE
      let refreshFails = false
      setUp({
        routes: {
          [path]: () =>
            refreshFails ? apiErrorResponse(500) : jsonResponse(served),
          [CORRECT]: () => {
            served = corrected
            refreshFails = true
            return new Response(null, { status: 204 })
          },
        },
      })

      await openForm(user)
      const title = screen.getByRole('textbox', { name: 'Título' })
      await user.clear(title)
      await user.type(title, 'Título corrigido')
      await user.click(save())

      expect(
        await screen.findByText(/A correção foi salva, mas/)
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Corrigir a classificação' })
      ).not.toBeInTheDocument()
      refreshFails = false
      await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
      await vi.waitFor(async () => expect(await openButton()).toHaveFocus())
      await user.click(await openButton())
      expect(
        await screen.findByRole('textbox', { name: 'Título' })
      ).toHaveValue('Título corrigido')
    })

    it('should keep the published classification when its select is left while loading', async () => {
      const user = userEvent.setup()
      let release = () => {}
      const loaded = new Promise<void>(resolve => {
        release = resolve
      })
      setUp({
        routes: {
          '/api/complaint-categories': async () => {
            await loaded
            return jsonResponse({ categories: [MEDICINE, WAITING] })
          },
        },
      })

      await user.click(await openButton())
      await user.click(category())
      await user.click(screen.getByRole('textbox', { name: 'Título' }))
      release()

      await within(category()).findByRole('option', { name: MEDICINE.name })
      await vi.waitFor(() => expect(category()).toHaveValue(MEDICINE.id))
    })
  })
})
