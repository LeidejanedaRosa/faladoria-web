import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }
const CASE = '/dashboard/reclamacoes/cmp_talk?situacao=em-analise'
const TITLE = 'Falta de pediatra na UBS Jardim Andere'
const SEEN_UNTIL = '2026-12-21T13:40:00.000Z'
const LATEST = 'hoje fui de novo e continua sem pediatra'

const OPEN_WINDOW = {
  freeTextWindowClosesAt: '2999-01-01T00:00:00.000Z',
  hasPendingInvite: false,
}

// Enough messages to push the latest one below the fold, on the phone and on the desktop.
const earlier = Array.from({ length: 8 }, (_, index) => ({
  kind: index % 2 ? 'citizenMessage' : 'outboundMessage',
  description: `Mensagem anterior ${index + 1}`,
  occurredAt: `2026-12-18T1${index}:00:00.000Z`,
  authorName: index % 2 ? undefined : 'Ana Souza',
}))

const detail = (overrides: Record<string, unknown> = {}) => ({
  id: 'cmp_talk',
  status: 'inReview',
  receivedAt: '2026-12-17T19:20:00.000Z',
  contactName: 'Ana Paula',
  phone: '5535999990001',
  rawMessage: 'meu filho precisa de pediatra',
  informedLocation: { city: 'Varginha', state: 'MG' },
  curatedData: {
    title: TITLE,
    description: 'A unidade está sem pediatra.',
    city: 'Varginha',
    state: 'MG',
  },
  timeline: [
    ...earlier,
    {
      kind: 'internalNote',
      description: 'Ligar para a UBS',
      occurredAt: '2026-12-20T10:00:00.000Z',
      authorName: 'Ana Souza',
    },
    { kind: 'citizenMessage', description: LATEST, occurredAt: SEEN_UNTIL },
  ],
  isUnread: true,
  seenUntil: SEEN_UNTIL,
  citizenMessaging: OPEN_WINDOW,
  ...overrides,
})

interface Calls {
  read: unknown[]
  messages: unknown[]
  invites: unknown[]
}

interface Answer {
  status: number
  json?: unknown
}

const mockApis = async (
  page: Page,
  {
    complaint = detail(),
    answerMessage = { status: 204 } as Answer,
    answerInvite = { status: 204 } as Answer,
    // What the case looks like once an invitation went out, as the API would answer the reload.
    afterInvite = undefined as ReturnType<typeof detail> | undefined,
  } = {}
) => {
  const calls: Calls = { read: [], messages: [], invites: [] }
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-30T12:00:00Z' },
        user: {
          id: 'usr_me',
          name: 'Bia Rocha',
          email: 'bia@faladoria.org',
          role: 'assistant',
          assignedCities: [{ city: 'Varginha', state: 'MG' }],
          mustChangePassword: false,
          credentialExpiresAt: null,
        },
      },
    })
  )
  await mockComplaintCounts(page)
  await mockComplaintsList(page)
  await page.route(`${E2E_API_URL}/api/complaints/cmp_talk`, route =>
    route.fulfill({
      json: (calls.invites.length && afterInvite) || complaint,
    })
  )
  await page.route(`${E2E_API_URL}/api/complaints/invite`, route => {
    calls.invites.push(route.request().postDataJSON())
    return route.fulfill(answerInvite)
  })
  await page.route(`${E2E_API_URL}/api/complaints/read`, route => {
    calls.read.push(route.request().postDataJSON())
    return route.fulfill({ status: 204 })
  })
  await page.route(`${E2E_API_URL}/api/complaints/messages`, route => {
    calls.messages.push(route.request().postDataJSON())
    return route.fulfill(answerMessage)
  })
  return calls
}

const goTo = (page: Page) => page.goto(CASE, { waitUntil: 'domcontentloaded' })
const drawer = (page: Page) => page.getByRole('dialog', { name: TITLE })
const messages = (page: Page) => page.getByRole('list', { name: 'Mensagens' })
const replyField = (page: Page) =>
  page.getByRole('textbox', { name: 'Escreva para quem reclamou' })

test.describe('Complaint conversation', () => {
  test.describe('Rendering & Structure', () => {
    test('should open an unread case on its conversation, at the latest message, and mark it read', async ({
      page,
    }) => {
      const calls = await mockApis(page)
      await goTo(page)

      await expect(
        drawer(page).getByRole('tab', { name: 'Conversa Nova' })
      ).toHaveAttribute('aria-selected', 'true')
      await expect(messages(page).getByText(LATEST)).toBeInViewport()
      await expect(replyField(page)).toBeInViewport()
      await expect
        .poll(() => calls.read)
        .toEqual([{ complaintId: 'cmp_talk', seenUntil: SEEN_UNTIL }])
    })

    test('should keep team notes out of the conversation, with the complaint as the first message', async ({
      page,
    }) => {
      await mockApis(page)
      await goTo(page)

      const items = messages(page).getByRole('listitem')
      await expect(items.first()).toContainText('Ana Paula')
      await expect(items.first()).toContainText('meu filho precisa de pediatra')
      await expect(items).toHaveCount(10)
      await expect(messages(page)).not.toContainText('Ligar para a UBS')
    })

    test('should open a read case on its summary, and mark nothing', async ({
      page,
    }) => {
      const calls = await mockApis(page, {
        complaint: detail({ isUnread: false }),
      })
      await goTo(page)

      await expect(
        drawer(page).getByRole('tab', { name: 'Resumo' })
      ).toHaveAttribute('aria-selected', 'true')
      await drawer(page).getByRole('tab', { name: 'Conversa' }).click()
      await expect(messages(page).getByText(LATEST)).toBeInViewport()
      expect(calls.read).toEqual([])
    })
  })

  test.describe('Sending', () => {
    test('should send the reply with what the screen showed, and clear the field', async ({
      page,
    }) => {
      const calls = await mockApis(page)
      await goTo(page)

      await replyField(page).fill('Vamos cobrar a UBS hoje.')
      await drawer(page).getByRole('button', { name: 'Enviar' }).click()

      await expect(drawer(page).getByRole('status')).toHaveText(
        'Mensagem enviada pelo WhatsApp.'
      )
      await expect(replyField(page)).toHaveValue('')
      expect(calls.messages).toEqual([
        {
          complaintId: 'cmp_talk',
          text: 'Vamos cobrar a UBS hoje.',
          seenUntil: SEEN_UNTIL,
        },
      ])
    })

    test('should say not to send again when the timeline record is pending (202)', async ({
      page,
    }) => {
      await mockApis(page, {
        answerMessage: { status: 202, json: { timelineRecord: 'pending' } },
      })
      await goTo(page)

      await replyField(page).fill('Vamos cobrar a UBS hoje.')
      await drawer(page).getByRole('button', { name: 'Enviar' }).click()

      await expect(drawer(page).getByRole('status')).toContainText(
        'não envie de novo'
      )
    })

    test('should keep the text and tell what the API did when the window closed (409)', async ({
      page,
    }) => {
      await mockApis(page, {
        answerMessage: {
          status: 409,
          json: {
            statusCode: 409,
            code: 'CITIZEN_WINDOW_CLOSED',
            message: 'Enviamos um convite para a pessoa retomar a conversa.',
          },
        },
      })
      await goTo(page)

      await replyField(page).fill('Vamos cobrar a UBS hoje.')
      await drawer(page).getByRole('button', { name: 'Enviar' }).click()

      await expect(drawer(page).getByRole('alert')).toHaveText(
        'Sua mensagem não foi enviada. Enviamos um convite para a pessoa retomar a conversa.'
      )
      await expect(replyField(page)).toHaveValue('Vamos cobrar a UBS hoje.')
    })

    test('should send nothing blank, and point at the field', async ({
      page,
    }) => {
      const calls = await mockApis(page)
      await goTo(page)

      await drawer(page).getByRole('button', { name: 'Enviar' }).click()

      await expect(replyField(page)).toBeFocused()
      await expect(replyField(page)).toHaveAttribute('aria-invalid', 'true')
      expect(calls.messages).toEqual([])
    })

    test('should offer an invitation instead of the field once the window closed', async ({
      page,
    }) => {
      await mockApis(page, {
        complaint: detail({
          citizenMessaging: {
            freeTextWindowClosesAt: '2026-12-19T12:52:00.000Z',
            hasPendingInvite: false,
          },
        }),
      })
      await goTo(page)

      await expect(drawer(page)).toContainText('Faz mais de 24 horas')
      await expect(
        drawer(page).getByRole('button', { name: 'Enviar convite' })
      ).toBeVisible()
      await expect(replyField(page)).toHaveCount(0)
    })
  })

  test.describe('Inviting', () => {
    const CLOSED = {
      freeTextWindowClosesAt: '2026-12-19T12:52:00.000Z',
      hasPendingInvite: false,
    }
    const closed = detail({ isUnread: false, citizenMessaging: CLOSED })
    const invited = detail({
      isUnread: false,
      citizenMessaging: { ...CLOSED, hasPendingInvite: true },
      timeline: [
        ...closed.timeline,
        {
          kind: 'reengagementInvite',
          description: 'Convite',
          occurredAt: '2026-12-28T12:00:00.000Z',
          authorName: 'Bia Rocha',
        },
      ],
    })
    const openConversation = (page: Page) =>
      drawer(page).getByRole('tab', { name: 'Conversa' }).click()
    const inviteButton = (page: Page) =>
      drawer(page).getByRole('button', { name: 'Enviar convite' })

    test('should invite with what the screen showed, then only say it is waiting for the answer', async ({
      page,
    }) => {
      const calls = await mockApis(page, {
        complaint: closed,
        afterInvite: invited,
      })
      await goTo(page)
      await openConversation(page)

      await inviteButton(page).click()

      await expect(drawer(page)).toContainText(
        'Convite enviado. Quando a pessoa responder'
      )
      await expect(messages(page)).toContainText(
        'Bia Rocha enviou um convite para retomar a conversa'
      )
      await expect(inviteButton(page)).toHaveCount(0)
      // Said once on screen (the notice); the result of the click is for screen readers.
      await expect(drawer(page).getByRole('status')).toHaveText(
        'Convite enviado pelo WhatsApp.'
      )
      await expect(drawer(page).getByRole('status')).toHaveClass(/sr-only/)
      expect(calls.invites).toEqual([
        { complaintId: 'cmp_talk', seenUntil: SEEN_UNTIL },
      ])
    })

    test('should keep the button and point to the administration when invitations are not set up', async ({
      page,
    }) => {
      await mockApis(page, {
        complaint: closed,
        answerInvite: {
          status: 503,
          json: { statusCode: 503, code: 'INVITE_UNAVAILABLE', message: 'x' },
        },
      })
      await goTo(page)
      await openConversation(page)

      await inviteButton(page).click()

      await expect(drawer(page).getByRole('alert')).toHaveText(
        'O convite pelo WhatsApp não está disponível agora. Avise a administração.'
      )
      await expect(inviteButton(page)).toBeVisible()
    })
  })

  test.describe('Accessibility', () => {
    test('should have no axe violations on the conversation', async ({
      page,
    }) => {
      await mockApis(page)
      await goTo(page)
      await expect(messages(page).getByText(LATEST)).toBeVisible()

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()

      expect(results.violations).toEqual([])
    })

    test('should move between Resumo and Conversa with the arrows', async ({
      page,
    }) => {
      await mockApis(page)
      await goTo(page)
      const conversation = drawer(page).getByRole('tab', { name: /Conversa/ })
      await conversation.focus()

      await page.keyboard.press('ArrowLeft')

      const summary = drawer(page).getByRole('tab', { name: 'Resumo' })
      await expect(summary).toBeFocused()
      await expect(summary).toHaveAttribute('aria-selected', 'true')
      await expect(messages(page)).toBeHidden()
    })
  })

  test.describe('Responsive Layout', () => {
    for (const [name, size] of [
      ['desktop', DESKTOP],
      ['phone', MOBILE],
    ] as const) {
      test(`should keep every message inside the drawer on the ${name}, the person left and the team right`, async ({
        page,
      }) => {
        await page.setViewportSize(size)
        await mockApis(page)
        await goTo(page)
        await expect(messages(page).getByText(LATEST)).toBeVisible()

        const box = (await drawer(page).boundingBox())!
        const overflow = await drawer(page).evaluate(
          element => element.scrollWidth - element.clientWidth
        )
        expect(overflow).toBe(0)

        const person = (await messages(page).getByText(LATEST).boundingBox())!
        const team = (await messages(page)
          .getByText('Mensagem anterior 7')
          .boundingBox())!
        expect(person.x).toBeLessThan(box.x + box.width / 2)
        expect(team.x + team.width).toBeGreaterThan(box.x + box.width / 2)
        // Full-width rows would pass both checks above: the sides must also differ.
        expect(team.x).toBeGreaterThan(person.x)
      })
    }
  })
})
