import { buildComplaintDetail } from '@/test/fixtures/complaints'
import { ANA, buildUser, CARLA } from '@/test/fixtures/users'
import {
  apiErrorResponse,
  calledPaths,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { focusManager } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useComplaint } from '../../hooks/useComplaint'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../../services/complaintsApi'
import { ComplaintTreatment } from '../ComplaintTreatment'

const CLAIM = '/api/complaints/claim'
const REASSIGN = '/api/complaints/reassign'
const USERS = '/api/users'

const ASSISTANT: ComplaintViewer = { id: ANA.id, role: 'assistant' }
const ADMIN: ComplaintViewer = { id: CARLA.id, role: 'admin' }

const LUANA = buildUser({ id: 'usr_luana', name: 'Luana Prado' })
const JOAO = buildUser({
  id: 'usr_joao',
  name: 'João Lima',
  assignedCities: [{ city: 'Alfenas', state: 'MG' }],
})

const IN_PROGRESS = buildComplaintDetail({ status: 'inProgress' })

type Handler = () => Response | Promise<Response>

/** The tab inside a drawer that reads the case from its query, as the real one: after each
 * action the case is fetched again, and the screen follows what the API says now. */
const Drawer = ({ viewer }: { viewer: ComplaintViewer }) => {
  const { data } = useComplaint(IN_PROGRESS.id)
  return data ? <ComplaintTreatment complaint={data} viewer={viewer} /> : null
}

const setUp = ({
  complaint = IN_PROGRESS,
  viewer = ASSISTANT,
  users = [ANA, LUANA, JOAO, CARLA],
  routes = {},
}: {
  complaint?: ComplaintDetail
  viewer?: ComplaintViewer
  users?: unknown[]
  routes?: Record<string, Handler>
} = {}) => {
  const fetchMock = stubApi()
  const state = { complaint: { ...complaint } }
  const holder = (id: string) => ({
    assignedTo: id,
    assignedToName: [ANA, LUANA, CARLA].find(user => user.id === id)?.name,
  })
  routeApi(fetchMock, {
    [`/api/complaints/${complaint.id}`]: () => jsonResponse(state.complaint),
    [USERS]: () => jsonResponse(users),
    [CLAIM]: () => {
      Object.assign(state.complaint, holder(viewer.id))
      return new Response(null, { status: 204 })
    },
    [REASSIGN]: () => {
      const body = JSON.parse(String(fetchMock.mock.lastCall?.[1]?.body)) as {
        assigneeId: string
      }
      Object.assign(state.complaint, holder(body.assigneeId))
      return new Response(null, { status: 204 })
    },
    ...routes,
  })
  render(<Drawer viewer={viewer} />, { wrapper: createQueryWrapper() })
  return { fetchMock, state }
}

const bodiesSentTo = (fetchMock: ReturnType<typeof stubApi>, path: string) =>
  fetchMock.mock.calls
    .filter(([input]) => new URL(String(input)).pathname === path)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown)

const passTo = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string
) => {
  const field = await screen.findByLabelText('Passar para')
  await within(field).findByRole('option', { name })
  await user.selectOptions(field, name)
  await user.click(screen.getByRole('button', { name: 'Passar caso' }))
}

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintAssignee', () => {
  describe('taking a case', () => {
    it('should take a case nobody has, and move the focus to who has it now', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await user.click(
        await screen.findByRole('button', { name: 'Assumir caso' })
      )

      expect(await screen.findByText('O caso está com você.')).toHaveFocus()
      expect(bodiesSentTo(fetchMock, CLAIM)).toEqual([
        { complaintId: IN_PROGRESS.id },
      ])
      expect(
        screen.queryByRole('button', { name: 'Assumir caso' })
      ).not.toBeInTheDocument()
    })

    it('should say so, and show who has it, when a colleague took it first', async () => {
      const user = userEvent.setup()
      const { state } = setUp({
        routes: {
          [CLAIM]: () => {
            Object.assign(state.complaint, {
              assignedTo: LUANA.id,
              assignedToName: LUANA.name,
            })
            return apiErrorResponse(409, 'COMPLAINT_ALREADY_ASSIGNED')
          },
        },
      })

      await user.click(
        await screen.findByRole('button', { name: 'Assumir caso' })
      )

      // The pressed button is gone: the focus lands on who has the case, and the reason stays.
      expect(
        await screen.findByText('O caso está com Luana Prado.')
      ).toHaveFocus()
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Outra pessoa assumiu este caso antes/
      )
      expect(
        screen.queryByRole('button', { name: 'Assumir caso' })
      ).not.toBeInTheDocument()
    })

    it('should keep the button and explain a failed claim while nobody has the case', async () => {
      const user = userEvent.setup()
      setUp({ routes: { [CLAIM]: () => apiErrorResponse(500) } })

      await user.click(
        await screen.findByRole('button', { name: 'Assumir caso' })
      )

      expect(await screen.findByRole('alert')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Assumir caso' })
      ).toBeInTheDocument()
    })

    it("should not let an assistant take a colleague's case, nor read the accounts", async () => {
      const { fetchMock } = setUp({
        complaint: {
          ...IN_PROGRESS,
          assignedTo: LUANA.id,
          assignedToName: LUANA.name,
        },
      })

      expect(
        await screen.findByText('O caso está com Luana Prado.')
      ).toBeInTheDocument()
      expect(screen.getByText(/fale com a administração/)).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Assumir caso' })
      ).not.toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(USERS)
    })
  })

  describe('passing a case on (admin)', () => {
    const WITH_ANA = {
      ...IN_PROGRESS,
      assignedTo: ANA.id,
      assignedToName: ANA.name,
    }

    it('should offer only the other assistants of the case city', async () => {
      setUp({ complaint: WITH_ANA, viewer: ADMIN })

      const field = await screen.findByLabelText('Passar para')
      await within(field).findByRole('option', { name: LUANA.name })
      // Not Ana (she has it), not João (Alfenas), not Carla (an admin).
      expect(
        within(field)
          .getAllByRole('option')
          .map(option => option.textContent)
      ).toEqual(['Escolha a assistente', LUANA.name])
    })

    it('should pass the case, say who got it, and start the choice afresh', async () => {
      const user = userEvent.setup()
      const { fetchMock, state } = setUp({ complaint: WITH_ANA, viewer: ADMIN })

      await passTo(user, LUANA.name)

      expect(
        await screen.findByText(/Caso passado para Luana Prado/)
      ).toBeInTheDocument()
      expect(bodiesSentTo(fetchMock, REASSIGN)).toEqual([
        { complaintId: IN_PROGRESS.id, assigneeId: LUANA.id },
      ])
      expect(
        await screen.findByText('O caso está com Luana Prado.')
      ).toBeInTheDocument()

      // Another admin hands it back to Ana: Luana returns to the list, and must not come back
      // already chosen, a click away from passing the case to her again.
      Object.assign(state.complaint, {
        assignedTo: ANA.id,
        assignedToName: ANA.name,
      })
      act(() => {
        focusManager.setFocused(false)
        focusManager.setFocused(true)
      })
      expect(
        await screen.findByText('O caso está com Ana Souza.')
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Passar para')).toHaveValue('')
    })

    it('should ask for a person, and send nothing, with none chosen', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp({ complaint: WITH_ANA, viewer: ADMIN })

      await screen.findByRole('option', { name: LUANA.name })
      await user.click(screen.getByRole('button', { name: 'Passar caso' }))

      expect(screen.getByText('Escolha a assistente.')).toBeInTheDocument()
      expect(screen.getByLabelText('Passar para')).toHaveFocus()
      expect(calledPaths(fetchMock)).not.toContain(REASSIGN)

      // Once a person is chosen, the field is right: the error goes.
      await user.selectOptions(screen.getByLabelText('Passar para'), LUANA.name)
      expect(
        screen.queryByText('Escolha a assistente.')
      ).not.toBeInTheDocument()
    })

    it('should mark a person who can no longer take the case on the field, and reload the team', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp({
        complaint: WITH_ANA,
        viewer: ADMIN,
        routes: { [REASSIGN]: () => apiErrorResponse(400, 'INVALID_ASSIGNEE') },
      })

      await passTo(user, LUANA.name)

      expect(
        await screen.findByText(/não pode mais receber o caso/)
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Passar para')).toHaveFocus()
      expect(screen.getByLabelText('Passar para')).toHaveValue('')
      await waitFor(() =>
        expect(
          calledPaths(fetchMock).filter(path => path === USERS).length
        ).toBeGreaterThan(1)
      )
    })

    it('should drop a failed claim once the admin passes the case, and keep the focus on the form', async () => {
      const user = userEvent.setup()
      setUp({ viewer: ADMIN, routes: { [CLAIM]: () => apiErrorResponse(500) } })

      await user.click(
        await screen.findByRole('button', { name: 'Assumir caso' })
      )
      expect(await screen.findByRole('alert')).toBeInTheDocument()

      await passTo(user, LUANA.name)

      expect(
        await screen.findByText(/Caso passado para Luana Prado/)
      ).toBeInTheDocument()
      expect(
        await screen.findByText('O caso está com Luana Prado.')
      ).not.toHaveFocus()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('should clear a failed pass once the admin chooses again', async () => {
      const user = userEvent.setup()
      setUp({
        viewer: ADMIN,
        routes: { [REASSIGN]: () => apiErrorResponse(500) },
      })

      await passTo(user, LUANA.name)
      const field = screen.getByLabelText('Passar para')
      await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'))

      await user.selectOptions(field, ANA.name)

      expect(field).not.toHaveAttribute('aria-invalid', 'true')
      expect(
        screen.queryByText('Não foi possível concluir agora. Tente de novo.')
      ).not.toBeInTheDocument()
    })

    it('should drop a choice that another admin took off the list, so it does not come back by itself', async () => {
      const user = userEvent.setup()
      const { state } = setUp({ viewer: ADMIN })
      const reload = async (holder: typeof ANA, text: string) => {
        Object.assign(state.complaint, {
          assignedTo: holder.id,
          assignedToName: holder.name,
        })
        act(() => {
          focusManager.setFocused(false)
          focusManager.setFocused(true)
        })
        expect(await screen.findByText(text)).toBeInTheDocument()
      }

      const field = await screen.findByLabelText('Passar para')
      await within(field).findByRole('option', { name: LUANA.name })
      await user.selectOptions(field, LUANA.name)

      await reload(LUANA, 'O caso está com Luana Prado.')
      await reload(ANA, 'O caso está com Ana Souza.')

      await within(field).findByRole('option', { name: LUANA.name })
      expect(field).toHaveValue('')
    })

    it('should point to the team when nobody serves the city, in a new tab', async () => {
      setUp({ viewer: ADMIN, users: [JOAO, CARLA] })

      expect(
        await screen.findByText(/^Nenhuma assistente atende Varginha \(MG\)/)
      ).toBeInTheDocument()
      const link = screen.getByRole('link', {
        name: 'Cadastrar em Equipe (abre em nova aba)',
      })
      expect(link).toHaveAttribute('href', '/dashboard/equipe')
      expect(link).toHaveAttribute('target', '_blank')
    })

    it('should say nobody else serves the city when the one who has it is the only one', async () => {
      setUp({ complaint: WITH_ANA, viewer: ADMIN, users: [ANA, JOAO, CARLA] })

      expect(
        await screen.findByText(/^Nenhuma outra assistente atende Varginha/)
      ).toBeInTheDocument()
      expect(
        within(screen.getByLabelText('Passar para')).getAllByRole('option')
      ).toHaveLength(1)
    })

    it('should tell the admin the case sits with a closed account', async () => {
      setUp({
        complaint: WITH_ANA,
        viewer: ADMIN,
        users: [{ ...ANA, status: 'deactivated' }, LUANA, CARLA],
      })

      expect(
        await screen.findByText(
          /a conta foi desativada. Passe para outra pessoa/
        )
      ).toBeInTheDocument()
    })
  })

  describe('in the "Tratar" tab', () => {
    it('should show no assignee on a closed case', async () => {
      const { fetchMock } = setUp({
        complaint: { ...IN_PROGRESS, status: 'resolved' },
      })

      await waitFor(() =>
        expect(calledPaths(fetchMock)).toContain(
          `/api/complaints/${IN_PROGRESS.id}`
        )
      )
      await new Promise(resolve => setTimeout(resolve, 50))
      expect(
        screen.queryByRole('heading', { name: 'Responsável' })
      ).not.toBeInTheDocument()
    })

    it('should show moderation only on a case still to publish', async () => {
      setUp()

      expect(
        await screen.findByRole('heading', { name: 'Responsável' })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: 'Publicar o caso' })
      ).not.toBeInTheDocument()
    })
  })
})
