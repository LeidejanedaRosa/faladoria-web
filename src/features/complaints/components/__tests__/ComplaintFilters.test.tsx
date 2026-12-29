import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { FilterOptions } from '../../hooks/useComplaintFilters'
import {
  type ComplaintFilters as Filters,
  MINE,
  placesOf,
} from '../../utils/complaintFilters'
import { ComplaintFilters } from '../ComplaintFilters'

const NONE: Filters = { state: '', city: '', assignee: '' }
const TWO_STATES = placesOf([
  { city: 'Varginha', state: 'MG' },
  { city: 'Alfenas', state: 'MG' },
  { city: 'Campinas', state: 'SP' },
])
const ADMIN_OPTIONS: FilterOptions = {
  places: TWO_STATES,
  people: [
    { id: 'usr_ana', name: 'Ana Souza', isDeactivated: false },
    { id: 'usr_rita', name: 'Rita Moraes', isDeactivated: true },
  ],
  hasAssignee: true,
}

const show = (filters: Filters = NONE, options = ADMIN_OPTIONS) => {
  const handlers = {
    onStateChange: vi.fn(),
    onCityChange: vi.fn(),
    onAssigneeChange: vi.fn(),
    onClear: vi.fn(),
  }
  render(<ComplaintFilters filters={filters} options={options} {...handlers} />)
  return handlers
}

const field = (name: string) => screen.getByRole('combobox', { name })

describe('ComplaintFilters', () => {
  it('offers the states, then the cities of the chosen one', () => {
    show({ ...NONE, state: 'MG' })

    expect(
      within(field('Cidade'))
        .getAllByRole('option')
        .map(option => option.textContent)
    ).toEqual(['Todas as cidades', 'Alfenas', 'Varginha'])
  })

  it('keeps the city closed until a state is chosen, and says why', () => {
    show()

    expect(field('Cidade')).toBeDisabled()
    expect(field('Cidade')).toHaveAccessibleDescription(
      'Escolha o estado primeiro.'
    )
  })

  it('asks only the city when every city is in one state, and sends the state with it', async () => {
    const handlers = show(NONE, {
      ...ADMIN_OPTIONS,
      places: placesOf([
        { city: 'Varginha', state: 'MG' },
        { city: 'Alfenas', state: 'MG' },
      ]),
    })

    expect(
      screen.queryByRole('combobox', { name: 'Estado' })
    ).not.toBeInTheDocument()
    await userEvent.selectOptions(field('Cidade'), 'Alfenas')

    expect(handlers.onCityChange).toHaveBeenCalledWith('MG', 'Alfenas')
  })

  it('shows no place at all for a single city: there is nothing to choose', () => {
    show(NONE, {
      ...ADMIN_OPTIONS,
      places: placesOf([{ city: 'Varginha', state: 'MG' }]),
    })

    expect(
      screen.queryByRole('combobox', { name: 'Cidade' })
    ).not.toBeInTheDocument()
  })

  it('names a closed account, whose cases can still be found and passed on', () => {
    show()

    expect(
      within(field('Responsável'))
        .getAllByRole('option')
        .map(option => option.textContent)
    ).toEqual([
      'Todos',
      'Comigo',
      'Sem responsável',
      'Ana Souza',
      'Rita Moraes (conta desativada)',
    ])
  })

  it('has no "Responsável" for the manager', () => {
    show(NONE, { ...ADMIN_OPTIONS, hasAssignee: false })

    expect(
      screen.queryByRole('combobox', { name: 'Responsável' })
    ).not.toBeInTheDocument()
  })

  it('offers to clear only once something is filtered', () => {
    show()
    expect(
      screen.queryByRole('button', { name: 'Limpar filtros' })
    ).not.toBeInTheDocument()
  })

  it('clears on request', async () => {
    const handlers = show({ ...NONE, state: 'MG' })

    await userEvent.click(
      screen.getByRole('button', { name: 'Limpar filtros' })
    )

    expect(handlers.onClear).toHaveBeenCalled()
  })

  it('keeps the person field waiting while the team loads, instead of reading "Todos"', () => {
    show(
      { ...NONE, assignee: 'usr_ana' },
      { ...ADMIN_OPTIONS, people: undefined }
    )

    expect(field('Responsável')).toBeDisabled()
    expect(field('Responsável')).toHaveDisplayValue('Carregando…')
  })

  it('opens the person field once the team is in, on the chosen person', () => {
    show({ ...NONE, assignee: 'usr_ana' })

    expect(field('Responsável')).toBeEnabled()
    expect(field('Responsável')).toHaveDisplayValue('Ana Souza')
  })

  it('opens and closes the fields behind the phone button, counting the place once', async () => {
    show({ state: 'MG', city: 'Varginha', assignee: MINE })
    const toggle = screen.getByRole('button', { name: 'Filtrar (2)' })
    const form = screen.getByRole('search', { name: 'Filtrar reclamações' })

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAttribute('aria-controls', form.id)
    await userEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(form).toHaveClass('flex')
  })
})
