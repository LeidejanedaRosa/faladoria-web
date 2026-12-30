import { MEDICINE, WAITING } from '@/test/fixtures/categories'
import { buildComplaintDetail } from '@/test/fixtures/complaints'
import {
  ALFENAS_SANTA_CASA,
  REGIONAL,
  UBS_VILA_PINTO,
} from '@/test/fixtures/occurrencePlaces'
import {
  apiErrorResponse,
  calledPaths,
  deferredResponse,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper, renderWithQueryClient } from '@/test/queryClient'

import { focusManager, useQuery } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useComplaint } from '../../hooks/useComplaint'
import type { ComplaintDetail } from '../../services/complaintsApi'
import { ComplaintModeration } from '../ComplaintModeration'

const APPROVE = '/api/complaints/approve'
const REJECT = '/api/complaints/reject'
const PLACES = '/api/occurrence-places'
const CATEGORIES = '/api/complaint-categories'

const SERVED = [
  { city: 'Alfenas', state: 'MG' },
  { city: 'Varginha', state: 'MG' },
]

const OPEN_CASE = buildComplaintDetail({
  status: 'open',
  curatedData: undefined,
  rawMessage: 'Sou a Maria, da Vila Pinto, e não tem pediatra',
  // As the bot may save it: in capitals, without the register's spelling.
  informedLocation: { city: 'VARGINHA', state: 'MG' },
})

type Handler = () => Response | Promise<Response>

const setUp = (routes: Record<string, Handler> = {}) => {
  const fetchMock = stubApi()
  routeApi(fetchMock, {
    '/api/public/service-areas': () => jsonResponse({ serviceAreas: SERVED }),
    [CATEGORIES]: () => jsonResponse({ categories: [MEDICINE, WAITING] }),
    [PLACES]: () => {
      const url = new URL(String(fetchMock.mock.lastCall?.[0]))
      const city = url.searchParams.get('city')
      const places = [REGIONAL, UBS_VILA_PINTO, ALFENAS_SANTA_CASA]
      return jsonResponse({
        occurrencePlaces: places.filter(place => place.city === city),
      })
    },
    [APPROVE]: () => new Response(null, { status: 204 }),
    [REJECT]: () => new Response(null, { status: 204 }),
    ...routes,
  })
  return fetchMock
}

const show = (
  complaint: ComplaintDetail = OPEN_CASE,
  { isAdmin = true } = {}
) =>
  renderWithQueryClient(
    <ComplaintModeration complaint={complaint} isAdmin={isAdmin} />
  )

const bodiesSentTo = (fetchMock: ReturnType<typeof stubApi>, path: string) =>
  fetchMock.mock.calls
    .filter(([input]) => new URL(String(input)).pathname === path)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown)

const placeQueries = (fetchMock: ReturnType<typeof stubApi>) =>
  fetchMock.mock.calls
    .map(([input]) => new URL(String(input)))
    .filter(url => url.pathname === PLACES)
    .map(url => url.searchParams.get('city'))

const fillTexts = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(
    await screen.findByLabelText('Título'),
    '  Falta de pediatra  '
  )
  await user.type(screen.getByLabelText('Relato'), 'A UBS está sem pediatra.')
}

const choose = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  option: string
) => {
  const field = await screen.findByLabelText(label)
  await within(field).findByRole('option', { name: option })
  await user.selectOptions(field, option)
}

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintModeration', () => {
  describe('publishing', () => {
    it('should send the texts, the city as the register spells it and the chosen ids', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()
      show()

      await fillTexts(user)
      await choose(user, 'Classificação', MEDICINE.name)
      await choose(user, 'Local', 'UBS Vila Pinto · UBS')
      await user.click(screen.getByRole('button', { name: 'Publicar caso' }))

      expect(await screen.findByText(/Caso publicado/)).toHaveFocus()
      expect(bodiesSentTo(fetchMock, APPROVE)).toEqual([
        {
          complaintId: OPEN_CASE.id,
          curatedData: {
            title: 'Falta de pediatra',
            description: 'A UBS está sem pediatra.',
            city: 'Varginha',
            state: 'MG',
            categoryId: MEDICINE.id,
            occurrencePlaceId: UBS_VILA_PINTO.id,
          },
        },
      ])
    })

    it('should start with empty texts, so nothing the person wrote is published unread', async () => {
      setUp()
      show()

      expect(await screen.findByLabelText('Título')).toHaveValue('')
      expect(screen.getByLabelText('Relato')).toHaveValue('')
      // The person's words stay on screen to be rewritten from.
      expect(screen.getByText(/Sou a Maria, da Vila Pinto/)).toBeInTheDocument()
    })

    it('should start on the served city the person named, whatever the spelling', async () => {
      setUp()
      show()

      expect(await screen.findByLabelText('Cidade')).toHaveDisplayValue(
        'Varginha (MG)'
      )
    })

    it('should send nothing and point at the first missing field', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()
      show()

      await user.click(
        await screen.findByRole('button', { name: 'Publicar caso' })
      )

      expect(await screen.findByLabelText('Título')).toHaveFocus()
      expect(screen.getByText('Escreva o relato.')).toBeInTheDocument()
      expect(screen.getByText('Escolha a classificação.')).toBeInTheDocument()
      expect(screen.getByText('Escolha o local.')).toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(APPROVE)
    })

    it('should leave the city to choose, and ask for no places, when the named one is not served', async () => {
      const fetchMock = setUp()
      show(
        buildComplaintDetail({
          ...OPEN_CASE,
          informedLocation: { city: 'Lavras', state: 'MG' },
        })
      )

      expect(await screen.findByLabelText('Cidade')).toHaveValue('')
      expect(
        screen.getByText(/A cidade informada \(Lavras \(MG\)\) não é atendida/)
      ).toBeInTheDocument()
      expect(screen.getByText('Escolha a cidade primeiro.')).toBeInTheDocument()
      expect(placeQueries(fetchMock)).toEqual([])
    })

    it('should clear the place and list the new city’s places on another city', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()
      show()

      await choose(user, 'Local', 'UBS Vila Pinto · UBS')
      await user.selectOptions(screen.getByLabelText('Cidade'), 'Alfenas (MG)')

      const place = screen.getByLabelText('Local')
      expect(place).toHaveValue('')
      expect(
        await within(place).findByRole('option', {
          name: 'Santa Casa de Alfenas · Hospital',
        })
      ).toBeInTheDocument()
      expect(
        within(place).queryByRole('option', { name: /UBS Vila Pinto/ })
      ).not.toBeInTheDocument()
      expect(placeQueries(fetchMock)).toEqual(['Varginha', 'Alfenas'])

      // The old city's place must not go out with the new city: the API would refuse the pair.
      await fillTexts(user)
      await choose(user, 'Classificação', MEDICINE.name)
      await user.click(screen.getByRole('button', { name: 'Publicar caso' }))
      expect(await screen.findByText('Escolha o local.')).toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(APPROVE)
    })

    it('should mark a classification removed meanwhile on its field and fetch the list again', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp({
        [APPROVE]: () => apiErrorResponse(400, 'INVALID_COMPLAINT_CATEGORY'),
      })
      show()

      await fillTexts(user)
      await choose(user, 'Classificação', MEDICINE.name)
      await choose(user, 'Local', 'UBS Vila Pinto · UBS')
      await user.click(screen.getByRole('button', { name: 'Publicar caso' }))

      expect(
        await screen.findByText(/Esta classificação acabou de ser removida/)
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Classificação')).toHaveFocus()
      await waitFor(() =>
        expect(
          calledPaths(fetchMock).filter(path => path === CATEGORIES)
        ).toHaveLength(2)
      )
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('should keep what was typed when the served cities fail to reload', async () => {
      const user = userEvent.setup()
      let citiesAnswered = 0
      setUp({
        '/api/public/service-areas': () =>
          citiesAnswered++ === 0
            ? jsonResponse({ serviceAreas: SERVED })
            : apiErrorResponse(500),
        [APPROVE]: () => apiErrorResponse(400, 'CURATED_CITY_NOT_SERVED'),
      })
      show()

      await fillTexts(user)
      await choose(user, 'Classificação', MEDICINE.name)
      await choose(user, 'Local', 'UBS Vila Pinto · UBS')
      await user.click(screen.getByRole('button', { name: 'Publicar caso' }))

      expect(
        await screen.findByText(/Esta cidade deixou de ser atendida/)
      ).toBeInTheDocument()
      await waitFor(() => expect(citiesAnswered).toBe(2))
      await new Promise(resolve => setTimeout(resolve, 50))
      expect(screen.getByLabelText('Título')).toHaveValue(
        '  Falta de pediatra  '
      )
      expect(screen.getByLabelText('Relato')).toHaveValue(
        'A UBS está sem pediatra.'
      )
    })

    it('should ask for the city again, and send nothing, when a reload drops it', async () => {
      const user = userEvent.setup()
      let citiesAnswered = 0
      const fetchMock = setUp({
        '/api/public/service-areas': () =>
          jsonResponse({
            serviceAreas: citiesAnswered++ === 0 ? SERVED : SERVED.slice(0, 1),
          }),
      })
      show()
      await fillTexts(user)
      await choose(user, 'Classificação', MEDICINE.name)
      await choose(user, 'Local', 'UBS Vila Pinto · UBS')
      // Leaving the selects: a blur on one of them would hand the form its new, empty value.
      await user.click(screen.getByLabelText('Título'))

      // Back to the window: the cities reload, and Varginha is no longer served. The city field
      // never had the focus, so nothing told the form its option went away.
      act(() => {
        focusManager.setFocused(false)
        focusManager.setFocused(true)
      })
      await waitFor(() => expect(citiesAnswered).toBe(2))
      await user.click(screen.getByRole('button', { name: 'Publicar caso' }))

      expect(await screen.findByText('Escolha a cidade.')).toBeInTheDocument()
      expect(screen.getByLabelText('Cidade')).toHaveFocus()
      expect(calledPaths(fetchMock)).not.toContain(APPROVE)
    })

    it('should say so above the form when someone else handled the case first', async () => {
      const user = userEvent.setup()
      setUp({
        [APPROVE]: () => apiErrorResponse(409, 'INVALID_COMPLAINT_TRANSITION'),
      })
      show()

      await fillTexts(user)
      await choose(user, 'Classificação', MEDICINE.name)
      await choose(user, 'Local', 'UBS Vila Pinto · UBS')
      await user.click(screen.getByRole('button', { name: 'Publicar caso' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Outra pessoa já tratou este caso.'
      )
    })
  })

  describe('a list with nothing to choose', () => {
    it('should give the admin the way to the city’s places, in a new tab', async () => {
      setUp({ [PLACES]: () => jsonResponse({ occurrencePlaces: [] }) })
      show()

      expect(
        await screen.findByText('Nenhum local cadastrado em Varginha.')
      ).toBeInTheDocument()
      const link = screen.getByRole('link', {
        name: 'Cadastrar em Configurações (abre em nova aba)',
      })
      expect(link).toHaveAttribute(
        'href',
        '/dashboard/locais?estado=MG&cidade=Varginha'
      )
      expect(link).toHaveAttribute('target', '_blank')
    })

    it('should tell the assistant, who cannot edit the lists, to ask the admin', async () => {
      setUp({ [CATEGORIES]: () => jsonResponse({ categories: [] }) })
      show(OPEN_CASE, { isAdmin: false })

      expect(
        await screen.findByText(/Nenhuma classificação cadastrada ainda/)
      ).toHaveTextContent('Peça à administração para cadastrar.')
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    })
  })

  describe('rejecting', () => {
    it('should ask for a reason before anything else', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()
      show()

      await user.click(
        await screen.findByRole('button', { name: 'Recusar caso' })
      )

      expect(screen.getByLabelText('Justificativa')).toHaveFocus()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(REJECT)
    })

    it('should send nothing when the person goes back from the confirmation', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()
      show()

      await user.type(
        await screen.findByLabelText('Justificativa'),
        'Não é do SUS'
      )
      await user.click(screen.getByRole('button', { name: 'Recusar caso' }))
      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Voltar',
        })
      )

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(REJECT)
    })

    it('should send the trimmed reason once confirmed, and say where the case went', async () => {
      const user = userEvent.setup()
      const fetchMock = setUp()
      show()

      await user.type(
        await screen.findByLabelText('Justificativa'),
        '  Não é do SUS  '
      )
      await user.click(screen.getByRole('button', { name: 'Recusar caso' }))
      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Recusar',
        })
      )

      expect(await screen.findByText(/Caso recusado/)).toHaveFocus()
      expect(bodiesSentTo(fetchMock, REJECT)).toEqual([
        { complaintId: OPEN_CASE.id, reason: 'Não é do SUS' },
      ])
    })

    it('should keep the confirmation open with the reason when the case changed meanwhile', async () => {
      const user = userEvent.setup()
      setUp({ [REJECT]: () => apiErrorResponse(409, 'COMPLAINT_CHANGED') })
      show()

      await user.type(
        await screen.findByLabelText('Justificativa'),
        'Não é do SUS'
      )
      await user.click(screen.getByRole('button', { name: 'Recusar caso' }))
      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Recusar',
        })
      )

      expect(
        await within(screen.getByRole('dialog')).findByText(
          /Outra pessoa mexeu neste caso ao mesmo tempo/
        )
      ).toBeInTheDocument()
    })
  })

  describe('the result, as the drawer reloads the case', () => {
    /** The drawer around the tab: the case comes from its query, and the folder counts (another
     * query under the same prefix) answer only when the test lets them. */
    const DrawerLike = () => {
      const { data } = useComplaint(OPEN_CASE.id)
      useQuery({
        queryKey: ['complaints', 'counts'],
        queryFn: () => countsAnswer(),
      })
      return data ? <ComplaintModeration complaint={data} isAdmin /> : null
    }
    let countsAnswer: () => Promise<unknown> = () => Promise.resolve({})

    const setUpDrawer = (after: ComplaintDetail['status']) => {
      let status: ComplaintDetail['status'] = 'open'
      const late = deferredResponse()
      let counted = 0
      countsAnswer = () =>
        counted++ === 0 ? Promise.resolve({}) : late.promise.then(r => r.json())
      setUp({
        [`/api/complaints/${OPEN_CASE.id}`]: () =>
          jsonResponse({ ...OPEN_CASE, status }),
        [APPROVE]: () => {
          status = after
          return new Response(null, { status: 204 })
        },
        [REJECT]: () => {
          status = after
          return new Response(null, { status: 204 })
        },
      })
      render(<DrawerLike />, { wrapper: createQueryWrapper() })
      return () => late.release(jsonResponse({}))
    }

    it('should say the case was rejected, not that someone else handled it', async () => {
      const user = userEvent.setup()
      const releaseCounts = setUpDrawer('rejected')

      await user.type(
        await screen.findByLabelText('Justificativa'),
        'Não é do SUS'
      )
      await user.click(screen.getByRole('button', { name: 'Recusar caso' }))
      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Recusar',
        })
      )
      releaseCounts()

      expect(await screen.findByText(/Caso recusado/)).toHaveFocus()
      expect(screen.queryByText(/já foi tratado/)).not.toBeInTheDocument()
    })

    it('should say the case was published, not that someone else handled it', async () => {
      const user = userEvent.setup()
      const releaseCounts = setUpDrawer('inReview')

      await fillTexts(user)
      await choose(user, 'Classificação', MEDICINE.name)
      await choose(user, 'Local', 'UBS Vila Pinto · UBS')
      await user.click(screen.getByRole('button', { name: 'Publicar caso' }))
      releaseCounts()

      expect(await screen.findByText(/Caso publicado/)).toHaveFocus()
      expect(screen.queryByText(/já foi tratado/)).not.toBeInTheDocument()
    })
  })

  it('should tell screen readers that every field is required', async () => {
    setUp()
    show()

    await screen.findByLabelText('Título')
    for (const label of [
      'Título',
      'Relato',
      'Cidade',
      'Classificação',
      'Local',
      'Justificativa',
    ]) {
      expect(screen.getByLabelText(label)).toHaveAttribute(
        'aria-required',
        'true'
      )
    }
  })

  it('should say where the case is when it left "Em aberto" in other hands', () => {
    setUp()
    show(buildComplaintDetail({ status: 'rejected' }))

    expect(
      screen.getByText(
        'Este caso já foi tratado por outra pessoa: agora está em Recusada.'
      )
    ).toHaveFocus()
    expect(
      screen.queryByRole('button', { name: 'Publicar caso' })
    ).not.toBeInTheDocument()
  })
})
