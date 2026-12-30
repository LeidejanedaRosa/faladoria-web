import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { COMPLAINTS, mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const MOBILE = { width: 390, height: 844 }
const CASE_ID = 'cmp_review'

/** The panel around one case in progress whose person asked for secrecy. The notes and the name
 * sharing follow each request. Returns the bodies the requests received, by route. */
const mockApis = async (page: Page) => {
  const found = COMPLAINTS.find(complaint => complaint.id === CASE_ID)!
  const state: Record<string, unknown> & { timeline: unknown[] } = {
    rawMessage: 'meu filho precisa de pediatra e nao tem',
    phone: '5535999990000',
    informedLocation: { city: 'Varginha', state: 'MG' },
    ...found,
    timeline: [
      {
        kind: 'statusNote',
        description: 'Encaminhado à regulação.',
        occurredAt: '2026-12-17T19:05:00.000Z',
        authorName: 'Bia Rocha',
      },
    ],
    status: 'inProgress',
    isUnread: false,
    isAnonymous: true,
    identitySharedWithManager: false,
  }
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-31T12:00:00Z' },
        user: {
          id: 'usr_me',
          name: 'Bia Rocha',
          email: 'eu@faladoria.org',
          role: 'admin',
          assignedCities: [{ city: 'Varginha', state: 'MG' }],
          mustChangePassword: false,
          credentialExpiresAt: null,
        },
      },
    })
  )
  await mockComplaintCounts(page)
  await mockComplaintsList(page)
  await page.route(`${E2E_API_URL}/api/complaints/${CASE_ID}`, route =>
    route.fulfill({ json: state })
  )
  await page.route(`${E2E_API_URL}/api/complaints/read`, route =>
    route.fulfill({ status: 204 })
  )
  await page.route(`${E2E_API_URL}/api/users`, route =>
    route.fulfill({ json: [] })
  )
  const sent: Record<'notes' | 'share', unknown[]> = { notes: [], share: [] }
  await page.route(`${E2E_API_URL}/api/complaints/notes`, route => {
    const body = route.request().postDataJSON() as { text: string }
    sent.notes.push(body)
    state.timeline = [
      ...state.timeline,
      {
        kind: 'internalNote',
        description: body.text,
        occurredAt: '2026-12-18T13:42:00.000Z',
        authorName: 'Bia Rocha',
      },
    ]
    return route.fulfill({ status: 204 })
  })
  await page.route(`${E2E_API_URL}/api/complaints/share-identity`, route => {
    sent.share.push(route.request().postDataJSON())
    state.identitySharedWithManager = true
    return route.fulfill({ status: 204 })
  })
  return sent
}

const openTab = async (page: Page) => {
  await page.goto(`/dashboard/reclamacoes/${CASE_ID}?situacao=em-andamento`, {
    waitUntil: 'domcontentloaded',
  })
  const drawer = page.getByRole('dialog').first()
  await drawer.getByRole('tab', { name: 'Tratar' }).click()
  await drawer
    .getByRole('heading', { name: 'Notas internas' })
    .waitFor({ timeout: 15000 })
  return drawer
}

test.describe('Complaint notes and name sharing', () => {
  test.describe('Rendering & Structure', () => {
    test('should save a note and list it first', async ({ page }) => {
      const sent = await mockApis(page)
      const drawer = await openTab(page)

      await drawer
        .getByRole('textbox', { name: 'Nova nota' })
        .fill('Liguei para a UBS.')
      await drawer.getByRole('button', { name: 'Salvar nota' }).click()

      await expect(drawer.getByText('Nota salva.')).toBeVisible()
      expect(sent.notes).toEqual([
        { complaintId: CASE_ID, text: 'Liguei para a UBS.' },
      ])
      const notes = drawer.getByRole('list', { name: /Notas do caso/ })
      await expect(notes.getByRole('listitem').first()).toContainText(
        'Liguei para a UBS.'
      )
      await expect(notes.getByRole('listitem').last()).toContainText(
        'o gestor também lê'
      )
      await expect(
        drawer.getByRole('textbox', { name: 'Nova nota' })
      ).toHaveValue('')
    })

    test("should share the person's name only with her consent", async ({
      page,
    }) => {
      const sent = await mockApis(page)
      const drawer = await openTab(page)

      await drawer.getByRole('button', { name: 'Liberar o nome' }).click()
      await expect(
        drawer.getByText('Marque que a pessoa concordou.')
      ).toBeVisible()
      expect(sent.share).toEqual([])

      await drawer.getByRole('checkbox', { name: /A pessoa concordou/ }).check()
      await drawer.getByRole('button', { name: 'Liberar o nome' }).click()

      await expect(
        drawer.getByText(/^O gestor vê o nome da pessoa/)
      ).toBeFocused()
      expect(sent.share).toEqual([
        { complaintId: CASE_ID, consentConfirmed: true },
      ])
      await expect(
        drawer.getByRole('button', { name: 'Desfazer a liberação' })
      ).toBeVisible()
    })
  })

  test.describe('Accessibility', () => {
    test('should have no WCAG violations, with the errors shown', async ({
      page,
    }) => {
      await mockApis(page)
      const drawer = await openTab(page)
      await drawer.getByRole('button', { name: 'Salvar nota' }).click()
      await drawer.getByRole('button', { name: 'Liberar o nome' }).click()
      await expect(drawer.getByText('Escreva a nota.')).toBeVisible()

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()

      expect(results.violations).toEqual([])
    })
  })

  test.describe('Responsive Layout', () => {
    test('should give the consent and the buttons a touch target, without scrolling sideways', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page)
      const drawer = await openTab(page)

      const targets = [
        drawer
          .locator('label')
          .filter({ has: page.getByRole('checkbox', { name: /concordou/ }) }),
        drawer.getByRole('button', { name: 'Liberar o nome' }),
        drawer.getByRole('button', { name: 'Salvar nota' }),
      ]
      for (const target of targets) {
        const box = (await target.boundingBox())!
        expect(box.height).toBeGreaterThanOrEqual(48)
      }
      const overflow = await drawer.evaluate(
        element => element.scrollWidth - element.clientWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
