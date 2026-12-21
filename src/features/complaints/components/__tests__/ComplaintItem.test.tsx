import { buildComplaint, buildRawComplaint } from '@/test/fixtures/complaints'

import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import type { ComplaintSummary } from '../../services/complaintsApi'
import { ComplaintItem } from '../ComplaintItem'

const renderItem = (
  complaint: ComplaintSummary,
  {
    isManager = false,
    showStatus = false,
  }: { isManager?: boolean; showStatus?: boolean } = {}
) =>
  render(
    <MemoryRouter initialEntries={['/dashboard?situacao=em-analise']}>
      <ul>
        <ComplaintItem
          complaint={complaint}
          viewerId='usr_ana'
          isManager={isManager}
          showStatus={showStatus}
        />
      </ul>
    </MemoryRouter>
  )

/** The value next to a label: the dt/dd pairs are what a screen reader reads. */
const valueOf = (label: string) =>
  within(
    screen.getByText(`${label}:`, { selector: 'dt' })
      .parentElement as HTMLElement
  ).getByRole('definition').textContent

describe('ComplaintItem', () => {
  it('shows the title, the city, who has the case and when it arrived', () => {
    renderItem(
      buildComplaint({ assignedTo: 'usr_ana', assignedToName: 'Ana Souza' })
    )

    expect(screen.getByText('Falta de pediatra na UBS')).toBeInTheDocument()
    expect(valueOf('Cidade')).toBe('Varginha/MG')
    expect(valueOf('Responsável')).toBe('Você')
    expect(valueOf('Recebida')).toBe('17/12, 16:20')
    expect(screen.getByText('17/12, 16:20').closest('time')).toHaveAttribute(
      'datetime',
      '2026-12-17T19:20:00.000Z'
    )
  })

  it('opens the case at its own address, keeping the folder', () => {
    renderItem(buildComplaint())

    expect(
      screen.getByRole('link', { name: 'Falta de pediatra na UBS' })
    ).toHaveAttribute(
      'href',
      '/dashboard/reclamacoes/cmp_1?situacao=em-analise'
    )
  })

  it('calls it news, not a message, for the manager', () => {
    renderItem(buildComplaint({ isUnread: true }), { isManager: true })

    expect(screen.getByText('Novidade')).toBeInTheDocument()
    expect(screen.queryByText('Nova mensagem')).not.toBeInTheDocument()
  })

  it('marks an unread message', () => {
    renderItem(buildComplaint({ isUnread: true }))

    expect(screen.getByText('Nova mensagem')).toBeInTheDocument()
  })

  it('shows no mark when everything was read', () => {
    renderItem(buildComplaint({ isUnread: false }))

    expect(screen.queryByText('Nova mensagem')).not.toBeInTheDocument()
  })

  it('names the status only in folders that hold more than one', () => {
    const { unmount } = renderItem(buildComplaint({ status: 'resolved' }), {
      showStatus: true,
    })
    expect(screen.getByText('Resolvida')).toBeInTheDocument()
    unmount()

    renderItem(buildComplaint({ status: 'resolved' }))
    expect(screen.queryByText('Resolvida')).not.toBeInTheDocument()
  })

  it("tells the team when the person's name does not reach the manager", () => {
    renderItem(buildComplaint({ contactName: 'José R.', isAnonymous: true }))

    expect(
      screen.getByText('José R. · Nome não vai ao gestor')
    ).toBeInTheDocument()
  })

  it('says the person left no name', () => {
    renderItem(buildRawComplaint({ contactName: undefined }))

    expect(screen.getByText('Sem nome')).toBeInTheDocument()
  })

  it('shows the manager who sent the case, and no contact line', () => {
    renderItem(buildComplaint({ contactName: 'Maria Aparecida' }), {
      isManager: true,
    })

    expect(valueOf('Enviada por')).toBe('Equipe Faladoria')
    expect(screen.queryByText('Responsável:')).not.toBeInTheDocument()
    expect(screen.queryByText('Maria Aparecida')).not.toBeInTheDocument()
  })
})
