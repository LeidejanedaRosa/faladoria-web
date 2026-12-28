import { useState } from 'react'

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { CitizenMessaging } from '../../services/complaintsApi'
import { ConversationReply } from '../ConversationReply'

const NOW = new Date('2026-12-21T15:00:00.000Z')
const OPEN: CitizenMessaging = {
  freeTextWindowClosesAt: '2026-12-22T13:30:00.000Z',
  hasPendingInvite: false,
}

/** The draft lives in the parent; this one keeps it like ComplaintConversation does. */
const Reply = ({
  messaging = OPEN,
  onSend = vi.fn(),
  onInvite = vi.fn(),
}: {
  messaging?: CitizenMessaging
  onSend?: (text: string) => void
  onInvite?: () => void
}) => {
  const [draft, setDraft] = useState('')
  return (
    <ConversationReply
      messaging={messaging}
      draft={draft}
      onDraftChange={setDraft}
      onSend={onSend}
      isSending={false}
      onInvite={onInvite}
      isInviting={false}
      now={NOW}
    />
  )
}

const field = () =>
  screen.getByRole('textbox', { name: 'Escreva para quem reclamou' })

describe('ConversationReply', () => {
  it('lets the team write while WhatsApp takes free text, and says until when', () => {
    render(<Reply />)

    expect(field()).toHaveAccessibleDescription(
      'Vai pelo WhatsApp. Dá para responder até 22/12, 10:30.'
    )
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument()
  })

  it('sends the text without the spaces around it', async () => {
    const onSend = vi.fn()
    render(<Reply onSend={onSend} />)

    await userEvent.type(field(), '  Vamos cobrar hoje.  ')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(onSend).toHaveBeenCalledWith('Vamos cobrar hoje.')
  })

  it('sends nothing when the text is blank, and says why at the field', async () => {
    const onSend = vi.fn()
    render(<Reply onSend={onSend} />)

    await userEvent.type(field(), '   ')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(onSend).not.toHaveBeenCalled()
    expect(field()).toHaveFocus()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
    expect(field()).toHaveAccessibleDescription(
      /^Escreva a mensagem antes de enviar\./
    )
  })

  it('closes at the very moment the window does', () => {
    render(
      <Reply
        messaging={{ ...OPEN, freeTextWindowClosesAt: NOW.toISOString() }}
      />
    )

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText(/Faz mais de 24 horas/)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Enviar convite' })
    ).toBeInTheDocument()
  })

  it('only asks to wait once an invitation is out', () => {
    render(
      <Reply
        messaging={{
          freeTextWindowClosesAt: '2026-12-21T12:00:00.000Z',
          hasPendingInvite: true,
        }}
      />
    )

    expect(screen.getByText(/^Convite enviado/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('asks for the invitation when the button is pressed', async () => {
    const onInvite = vi.fn()
    render(
      <Reply
        messaging={{ ...OPEN, freeTextWindowClosesAt: NOW.toISOString() }}
        onInvite={onInvite}
      />
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar convite' })
    )

    expect(onInvite).toHaveBeenCalledOnce()
  })
})
