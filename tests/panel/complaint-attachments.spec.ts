import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const FILES_URL = 'https://files.e2e.test'
const CASE = '/dashboard/reclamacoes/cmp_files?situacao=em-analise'
const TITLE = 'Fila na UBS do Centro'
const MOBILE = { width: 390, height: 844 }

/** A 1×1 PNG: the smallest image every engine decodes. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

/** A tenth of a second of silence, as WAV: decoded by every engine without codecs. */
const silence = () => {
  const samples = 800
  const wav = Buffer.alloc(44 + samples)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + samples, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(8000, 28)
  wav.writeUInt16LE(1, 32)
  wav.writeUInt16LE(8, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(samples, 40)
  wav.fill(128, 44)
  return wav
}

const MEDIA_TYPES: Record<string, string> = {
  att_img: 'image',
  att_aud: 'audio',
  att_doc: 'document',
}

const attachment = (id: string, hour: number) => ({
  kind: 'citizenAttachment',
  description: 'Anexo do cidadão',
  occurredAt: `2026-12-29T1${hour}:00:00.000Z`,
  attachment: { id, mediaType: MEDIA_TYPES[id] },
})

const detail = {
  id: 'cmp_files',
  status: 'inReview',
  receivedAt: '2026-12-29T09:00:00.000Z',
  contactName: 'Maria Aparecida',
  phone: '5535999990001',
  rawMessage: 'Mando a foto da fila.',
  informedLocation: { city: 'Varginha', state: 'MG' },
  curatedData: {
    title: TITLE,
    description: 'Fila de três horas.',
    city: 'Varginha',
    state: 'MG',
  },
  timeline: [
    // Stored before attachments could be opened: no reference to ask for.
    {
      kind: 'citizenAttachment',
      description: 'Anexo do cidadão',
      occurredAt: '2026-12-29T09:30:00.000Z',
    },
    attachment('att_img', 1),
    attachment('att_aud', 2),
    attachment('att_doc', 3),
  ],
  isUnread: false,
  citizenMessaging: {
    freeTextWindowClosesAt: '2999-01-01T00:00:00.000Z',
    hasPendingInvite: false,
  },
}

const mockApis = async (page: Page, { unavailable = false } = {}) => {
  const asked: unknown[] = []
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
  await page.route(`${E2E_API_URL}/api/complaints/cmp_files`, route =>
    route.fulfill({ json: detail })
  )
  await page.route(
    `${E2E_API_URL}/api/complaints/attachments/access`,
    route => {
      const body = route.request().postDataJSON()
      asked.push(body)
      if (unavailable) {
        return route.fulfill({
          status: 503,
          json: {
            statusCode: 503,
            code: 'ATTACHMENTS_UNAVAILABLE',
            message: 'x',
          },
        })
      }
      return route.fulfill({
        json: {
          url: `${FILES_URL}/${body.attachmentId}`,
          expiresAt: '2026-12-29T12:05:00.000Z',
          mediaType: MEDIA_TYPES[body.attachmentId],
        },
      })
    }
  )
  // On the context: the full-size tab is another page, which page.route would not reach.
  await page.context().route(`${FILES_URL}/**`, route => {
    const id = new URL(route.request().url()).pathname.slice(1)
    if (id === 'att_img') {
      return route.fulfill({ body: PIXEL, contentType: 'image/png' })
    }
    if (id === 'att_aud') {
      return route.fulfill({ body: silence(), contentType: 'audio/wav' })
    }
    return route.fulfill({
      body: '%PDF-1.4',
      contentType: 'application/pdf',
      headers: {
        'Content-Disposition': 'attachment; filename="documento.pdf"',
      },
    })
  })
  return asked
}

const openConversation = async (page: Page) => {
  await page.goto(CASE, { waitUntil: 'domcontentloaded' })
  const drawer = page.getByRole('dialog', { name: TITLE })
  await drawer.getByRole('tab', { name: 'Conversa' }).click()
  await drawer.getByRole('list', { name: 'Mensagens' }).waitFor()
  return drawer
}

test.describe('Complaint attachments', () => {
  test.describe('Rendering & Structure', () => {
    test('should show one bubble per file and ask for no link before a click', async ({
      page,
    }) => {
      const asked = await mockApis(page)
      const drawer = await openConversation(page)

      await expect(drawer.getByText('Enviou uma imagem.')).toBeVisible()
      await expect(
        drawer.getByRole('button', { name: 'Ouvir áudio' })
      ).toBeVisible()
      await expect(
        drawer.getByText('Enviou um anexo que não pode ser aberto aqui.')
      ).toBeVisible()
      expect(asked).toEqual([])
    })

    test('should show the image in the conversation, asking for that file only', async ({
      page,
    }) => {
      const asked = await mockApis(page)
      const drawer = await openConversation(page)

      await drawer.getByRole('button', { name: 'Abrir imagem' }).click()

      const picture = drawer.getByRole('img', {
        name: 'Imagem enviada por Maria Aparecida',
      })
      await expect(picture).toBeVisible()
      // `complete` alone is true for a broken image too: a decoded one has a width.
      await expect
        .poll(() =>
          picture.evaluate(img => (img as HTMLImageElement).naturalWidth)
        )
        .toBeGreaterThan(0)
      expect(asked).toEqual([
        { complaintId: 'cmp_files', attachmentId: 'att_img' },
      ])
    })

    test('should open the full size in a new tab with a fresh link, cut off from the panel', async ({
      page,
    }) => {
      const asked = await mockApis(page)
      const drawer = await openConversation(page)
      await drawer.getByRole('button', { name: 'Abrir imagem' }).click()

      const [tab] = await Promise.all([
        page.waitForEvent('popup'),
        drawer.getByRole('button', { name: /Abrir em tamanho real/ }).click(),
      ])

      await expect(tab).toHaveURL(`${FILES_URL}/att_img`)
      expect(await tab.evaluate(() => window.opener)).toBeNull()
      expect(asked).toHaveLength(2)
    })

    test('should download a document and say so, keeping the panel open', async ({
      page,
      browserName,
    }) => {
      await mockApis(page)
      const drawer = await openConversation(page)
      // Playwright's WebKit fires no download event for a mocked answer (a real server's does):
      // there, the file request is what can be checked (docs/TROUBLESHOOTING.md).
      const download =
        browserName === 'webkit'
          ? page.waitForRequest(`${FILES_URL}/att_doc`)
          : page.waitForEvent('download')

      await drawer.getByRole('button', { name: 'Baixar documento' }).click()

      const started = await download
      if ('suggestedFilename' in started) {
        expect(started.suggestedFilename()).toBe('documento.pdf')
      }
      await expect(drawer.getByText('O download começou.')).toBeVisible()
      await expect(page).toHaveURL(/cmp_files/)
    })

    test('should say opening is not available while the storage is not set up', async ({
      page,
    }) => {
      await mockApis(page, { unavailable: true })
      const drawer = await openConversation(page)

      await drawer.getByRole('button', { name: 'Abrir imagem' }).click()

      await expect(drawer.getByRole('alert')).toHaveText(
        'Abrir anexos ainda não está disponível.'
      )
    })
  })

  test.describe('Accessibility', () => {
    test('should move the focus to the player once the audio opens', async ({
      page,
    }) => {
      await mockApis(page)
      const drawer = await openConversation(page)

      await drawer.getByRole('button', { name: 'Ouvir áudio' }).click()

      await expect(drawer.locator('audio')).toBeFocused()
    })

    test('should move the focus to the full-size button once the image opens', async ({
      page,
    }) => {
      await mockApis(page)
      const drawer = await openConversation(page)

      await drawer.getByRole('button', { name: 'Abrir imagem' }).click()

      await expect(
        drawer.getByRole('button', {
          name: 'Abrir em tamanho real (abre em nova aba)',
        })
      ).toBeFocused()
    })

    test('should have no axe violations with the files open', async ({
      page,
    }) => {
      await mockApis(page)
      const drawer = await openConversation(page)
      await drawer.getByRole('button', { name: 'Abrir imagem' }).click()
      await drawer.getByRole('button', { name: 'Ouvir áudio' }).click()
      await expect(drawer.locator('audio')).toBeVisible()

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()

      expect(results.violations).toEqual([])
    })
  })

  test.describe('Responsive Layout', () => {
    test('should give the full-size button a 44px touch target on the phone', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page)
      const drawer = await openConversation(page)

      await drawer.getByRole('button', { name: 'Abrir imagem' }).click()
      const box = await drawer
        .getByRole('button', { name: /Abrir em tamanho real/ })
        .boundingBox()

      expect(box?.height).toBeGreaterThanOrEqual(44)
    })
  })
})
