import {
  apiErrorResponse,
  deferredResponse,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  AttachmentMediaType,
  AttachmentRef,
} from '../../services/complaintsApi'
import { ConversationAttachment } from '../ConversationAttachment'

const ACCESS = '/api/complaints/attachments/access'
const FILE_URL = 'https://files.test/att_1?sig=abc'

const linkTo = (mediaType: AttachmentMediaType, url = FILE_URL) =>
  jsonResponse({ url, expiresAt: '2026-12-29T12:05:00.000Z', mediaType })

const show = (
  attachment: AttachmentRef | undefined,
  answer: () => Response | Promise<Response> = () =>
    linkTo(attachment?.mediaType ?? 'image')
) => {
  const fetchMock = stubApi()
  routeApi(fetchMock, { [ACCESS]: answer })
  const view = render(
    <ConversationAttachment
      complaintId='cmp_1'
      attachment={attachment}
      personName='Maria Aparecida'
    />,
    { wrapper: createQueryWrapper() }
  )
  return { fetchMock, ...view }
}

const image = { id: 'att_1', mediaType: 'image' } as const
const FULL_SIZE = 'Abrir em tamanho real (abre em nova aba)'

/** A stand-in for the tab `window.open` gives, with the parts the panel touches. */
const fakeTab = () => {
  const tab = {
    opener: {} as unknown,
    location: { href: '' },
    close: vi.fn(),
  }
  vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
  return tab
}

/** Opens the image (first link), then answers the full-size click with `next`. */
const openFullSize = async (next: () => Response) => {
  let calls = 0
  const { fetchMock } = show(image, () =>
    ++calls === 1 ? linkTo('image') : next()
  )
  await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))
  await userEvent.click(await screen.findByRole('button', { name: FULL_SIZE }))
  return fetchMock
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('ConversationAttachment', () => {
  it('asks for nothing until the button is pressed: each link is logged', async () => {
    const { fetchMock } = show(image)

    expect(screen.getByText('Enviou uma imagem.')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Abrir imagem' })
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the image in place of the button and moves the focus to its full-size button', async () => {
    show(image)

    await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))

    const picture = await screen.findByRole('img', {
      name: 'Imagem enviada por Maria Aparecida',
    })
    expect(picture).toHaveAttribute('src', FILE_URL)
    expect(screen.getByRole('button', { name: FULL_SIZE })).toHaveFocus()
    expect(
      screen.queryByRole('button', { name: 'Abrir imagem' })
    ).not.toBeInTheDocument()
  })

  // The focus on the player is checked in the E2E: jsdom has no media controls to focus.
  it('plays an audio in the conversation, in place of the button', async () => {
    const { container } = show({ id: 'att_2', mediaType: 'audio' })

    await userEvent.click(screen.getByRole('button', { name: 'Ouvir áudio' }))

    await vi.waitFor(() =>
      expect(container.querySelector('audio')).toHaveAttribute('src', FILE_URL)
    )
    expect(container.querySelector('audio')).toHaveAttribute('controls')
    expect(
      screen.queryByRole('button', { name: 'Ouvir áudio' })
    ).not.toBeInTheDocument()
  })

  it('says it is opening while the link is on the way', async () => {
    const pending = deferredResponse()
    show(image, () => pending.promise)

    await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))

    expect(screen.getByRole('button', { name: /Abrindo/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    pending.release(linkTo('image'))
    expect(await screen.findByRole('img')).toBeInTheDocument()
  })

  it('downloads a document without leaving the page, and says so', async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.href).toBe(FILE_URL)
      })
    show({ id: 'att_3', mediaType: 'document' })

    await userEvent.click(
      screen.getByRole('button', { name: 'Baixar documento' })
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'O download começou.'
    )
    expect(click).toHaveBeenCalledOnce()
    expect(
      screen.getByRole('button', { name: 'Baixar documento' })
    ).toBeInTheDocument()
  })

  it('brings the button back when the 5-minute link has expired', async () => {
    show(image)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))

    fireEvent.error(await screen.findByRole('img'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O link do anexo venceu. Abra de novo.'
    )
    expect(
      screen.getByRole('button', { name: 'Abrir imagem' })
    ).toBeInTheDocument()
  })

  it('hands the focus back to the button when the expired file goes away', async () => {
    show(image)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))
    expect(await screen.findByRole('button', { name: FULL_SIZE })).toHaveFocus()

    fireEvent.error(screen.getByRole('img'))

    expect(
      await screen.findByRole('button', { name: 'Abrir imagem' })
    ).toHaveFocus()
  })

  it('leaves the focus where the person went while the link was on the way', async () => {
    const pending = deferredResponse()
    show(image, () => pending.promise)
    const reply = document.body.appendChild(document.createElement('textarea'))

    await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))
    reply.focus()
    pending.release(linkTo('image'))

    expect(await screen.findByRole('img')).toBeInTheDocument()
    expect(reply).toHaveFocus()
    reply.remove()
  })

  it('never puts a link other than https in the page', async () => {
    const { container } = show(image, () =>
      linkTo('image', 'javascript:alert(1)')
    )

    await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível abrir o anexo agora. Tente de novo.'
    )
    expect(container.querySelector('img, a')).toBeNull()
  })

  it('says opening is not available while the storage is not set up', async () => {
    show(image, () => apiErrorResponse(503, 'ATTACHMENTS_UNAVAILABLE'))

    await userEvent.click(screen.getByRole('button', { name: 'Abrir imagem' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Abrir anexos ainda não está disponível.'
    )
    expect(
      screen.getByRole('button', { name: 'Abrir imagem' })
    ).toBeInTheDocument()
  })

  it('clears the old error when the person tries again and it works', async () => {
    let calls = 0
    show(image, () =>
      ++calls === 1
        ? apiErrorResponse(404, 'ATTACHMENT_NOT_FOUND')
        : linkTo('image')
    )
    const button = screen.getByRole('button', { name: 'Abrir imagem' })

    await userEvent.click(button)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este anexo não foi encontrado.'
    )
    await userEvent.click(button)

    expect(await screen.findByRole('img')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('offers no button for a file stored before attachments could be opened', () => {
    const { fetchMock } = show(undefined)

    expect(
      screen.getByText('Enviou um anexo que não pode ser aberto aqui.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  describe('full size', () => {
    it('asks for a fresh link on the click and gives it to a tab cut off from the panel', async () => {
      const tab = fakeTab()

      const fetchMock = await openFullSize(() =>
        linkTo('image', 'https://files.test/att_1?sig=fresh')
      )

      await vi.waitFor(() =>
        expect(tab.location.href).toBe('https://files.test/att_1?sig=fresh')
      )
      expect(window.open).toHaveBeenCalledWith('', '_blank')
      expect(tab.opener).toBeNull()
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('closes the tab and says so when the fresh link is not https', async () => {
      const tab = fakeTab()

      await openFullSize(() => linkTo('image', 'javascript:alert(1)'))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível abrir o anexo agora. Tente de novo.'
      )
      expect(tab.close).toHaveBeenCalledOnce()
      expect(tab.location.href).toBe('')
    })

    it('closes the tab and tells why when the API refuses', async () => {
      const tab = fakeTab()

      await openFullSize(() => apiErrorResponse(404, 'ATTACHMENT_NOT_FOUND'))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Este anexo não foi encontrado.'
      )
      expect(tab.close).toHaveBeenCalledOnce()
    })

    it('asks for nothing when the browser blocks the new tab', async () => {
      vi.spyOn(window, 'open').mockReturnValue(null)

      const fetchMock = await openFullSize(() => linkTo('image'))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível abrir o anexo agora. Tente de novo.'
      )
      expect(fetchMock).toHaveBeenCalledOnce()
    })
  })
})
