import { act, render, screen } from '@testing-library/react'
import {
  MemoryRouter,
  type NavigateFunction,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { groupsFor } from '../../data/statusGroups'
import { useStatusTab } from '../useStatusTab'

let result: ReturnType<typeof useStatusTab>
let navigate: NavigateFunction

const Probe = ({ role }: { role: 'admin' | 'manager' }) => {
  result = useStatusTab(groupsFor(role))
  navigate = useNavigate()
  const { search } = useLocation()
  return <p data-testid='search'>{search}</p>
}

const renderAt = (role: 'admin' | 'manager', ...entries: string[]) =>
  render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Probe role={role} />
    </MemoryRouter>
  )

const address = () => screen.getByTestId('search').textContent

describe('useStatusTab', () => {
  it('opens the folder named in the address', () => {
    renderAt('admin', '/dashboard?situacao=concluidas')

    expect(result.active.label).toBe('Concluídas')
  })

  it('opens the first folder the role can see when the address names none', () => {
    renderAt('admin', '/dashboard')
    expect(result.active.label).toBe('Em aberto')
  })

  it("opens the manager's first folder when the address names one they cannot see", () => {
    renderAt('manager', '/dashboard?situacao=em-aberto')

    expect(result.active.label).toBe('Em análise')
  })

  it('writes the chosen folder to the address and keeps the other parameters', () => {
    renderAt('admin', '/dashboard?estado=MG')

    act(() => result.select(groupsFor('admin')[3]))

    expect(address()).toBe('?estado=MG&situacao=concluidas')
    expect(result.active.label).toBe('Concluídas')
  })

  it('replaces the history entry, so Back leaves the list instead of walking the tabs', () => {
    renderAt('admin', '/dashboard/equipe', '/dashboard')

    act(() => result.select(groupsFor('admin')[1]))
    act(() => result.select(groupsFor('admin')[2]))
    act(() => navigate(-1))

    expect(address()).toBe('')
  })
})
