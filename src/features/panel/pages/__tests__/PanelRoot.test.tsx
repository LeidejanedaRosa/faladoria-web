import { buildSession } from '@/test/fixtures/session'
import { jsonResponse, routeApi, stubApi } from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import type { SessionUser } from '@features/auth/services/authApi'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PanelRoot } from '../PanelRoot'

/** Ana leaves a draft in a panel form; when she comes back to the tab, the session is `next`. */
const leaveDraftThenBecome = async (next: Partial<SessionUser>) => {
  let session = buildSession()
  const fetchMock = stubApi()
  routeApi(fetchMock, { '/api/auth/get-session': () => jsonResponse(session) })
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path='/dashboard' element={<PanelRoot />}>
          <Route index element={<textarea aria-label='Resposta' />} />
        </Route>
      </Routes>
    </MemoryRouter>,
    { wrapper: createQueryWrapper() }
  )
  await userEvent.type(
    await screen.findByRole('textbox', { name: 'Resposta' }),
    'rascunho'
  )

  session = buildSession(next)
  fireEvent(document, new Event('visibilitychange', { bubbles: true }))
  // The new name on the header says the panel already knows the new session.
  await waitFor(() =>
    expect(screen.getAllByText(session.user.name).length).toBeGreaterThan(0)
  )
  return screen.getByRole('textbox', { name: 'Resposta' })
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('PanelRoot', () => {
  it("does not hand one person's draft to the next", async () => {
    const field = await leaveDraftThenBecome({
      id: 'usr_bia',
      name: 'Bia Rocha',
    })

    expect(field).toHaveValue('')
  })

  it('keeps the draft when only the name of the same person changed', async () => {
    const field = await leaveDraftThenBecome({ name: 'Ana Prado' })

    expect(field).toHaveValue('rascunho')
  })
})
