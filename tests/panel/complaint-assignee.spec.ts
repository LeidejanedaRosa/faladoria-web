import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { COMPLAINTS, mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }

type Role = 'admin' | 'assistant'

const ME = { admin: 'usr_me', assistant: 'usr_ana' } as const

const assistant = (id: string, name: string, city = 'Varginha') => ({
  id,
  name,
  email: `${id}@faladoria.org`,
  role: 'assistant',
  assignedCities: [{ city, state: 'MG' }],
  status: 'active',
  assignedComplaintCount: 1,
})

const ACCOUNTS = [
  assistant('usr_ana', 'Ana Souza'),
  assistant('usr_lu', 'Luana Prado'),
  assistant('usr_jo', 'João Lima', 'Alfenas'),
]

/** The panel around one case in progress, whose holder changes with each action. Returns the
 * bodies the actions received. */
const mockApis = async (page: Page, role: Role, caseId: string) => {
  const found = COMPLAINTS.find(complaint => complaint.id === caseId)!
  const state: Record<string, unknown> = {
    rawMessage: 'meu filho precisa de pediatra e nao tem',
    phone: '5535999990000',
    informedLocation: { city: 'Varginha', state: 'MG' },
    timeline: [],
    ...found,
    isUnread: false,
    curatedData: found.curatedData && {
      ...found.curatedData,
      description: 'A unidade está sem pediatra há três semanas.',
    },
  }
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-31T12:00:00Z' },
        user: {
          id: ME[role],
          name: role === 'admin' ? 'Bia Rocha' : 'Ana Souza',
          email: 'eu@faladoria.org',
          role,
          assignedCities: [{ city: 'Varginha', state: 'MG' }],
          mustChangePassword: false,
          credentialExpiresAt: null,
        },
      },
    })
  )
  await mockComplaintCounts(page)
  await mockComplaintsList(page)
  await page.route(`${E2E_API_URL}/api/complaints/${caseId}`, route =>
    route.fulfill({ json: state })
  )
  await page.route(`${E2E_API_URL}/api/users`, route =>
    route.fulfill({ json: ACCOUNTS })
  )
  const sent: Record<string, unknown[]> = { claim: [], reassign: [] }
  await page.route(`${E2E_API_URL}/api/complaints/claim`, route => {
    sent.claim.push(route.request().postDataJSON())
    Object.assign(state, { assignedTo: ME[role], assignedToName: 'Eu' })
    return route.fulfill({ status: 204 })
  })
  await page.route(`${E2E_API_URL}/api/complaints/reassign`, route => {
    const body = route.request().postDataJSON() as { assigneeId: string }
    sent.reassign.push(body)
    const person = ACCOUNTS.find(account => account.id === body.assigneeId)
    Object.assign(state, {
      assignedTo: body.assigneeId,
      assignedToName: person?.name,
    })
    return route.fulfill({ status: 204 })
  })
  return sent
}

const openTab = async (page: Page, caseId: string) => {
  await page.goto(`/dashboard/reclamacoes/${caseId}?situacao=em-analise`, {
    waitUntil: 'domcontentloaded',
  })
  const drawer = page.getByRole('dialog').first()
  await drawer.getByRole('tab', { name: 'Tratar' }).click()
  await drawer
    .getByRole('heading', { name: 'Responsável' })
    .waitFor({ timeout: 15000 })
  return drawer
}

test.describe('Complaint assignee', () => {
  test.describe('Rendering & Structure', () => {
    test('should let an assistant take a case nobody has', async ({ page }) => {
      const sent = await mockApis(page, 'assistant', 'cmp_review_anon')
      const drawer = await openTab(page, 'cmp_review_anon')

      await expect(
        drawer.getByText('Ninguém assumiu este caso ainda.')
      ).toBeVisible()
      await drawer.getByRole('button', { name: 'Assumir caso' }).click()

      await expect(drawer.getByText('O caso está com você.')).toBeFocused()
      expect(sent.claim).toEqual([{ complaintId: 'cmp_review_anon' }])
    })

    test('should let the admin pass a case to another assistant of its city', async ({
      page,
    }) => {
      const sent = await mockApis(page, 'admin', 'cmp_review')
      const drawer = await openTab(page, 'cmp_review')

      const field = drawer.getByLabel('Passar para')
      await expect(field.getByRole('option')).toHaveText([
        'Escolha a assistente',
        'Luana Prado',
      ])
      await field.selectOption({ label: 'Luana Prado' })
      await drawer.getByRole('button', { name: 'Passar caso' }).click()

      await expect(
        drawer
          .getByRole('status')
          .filter({ hasText: 'Caso passado para Luana Prado' })
      ).toBeVisible()
      await expect(
        drawer.getByText('O caso está com Luana Prado.')
      ).toBeVisible()
      expect(sent.reassign).toEqual([
        { complaintId: 'cmp_review', assigneeId: 'usr_lu' },
      ])
    })
  })

  test.describe('Accessibility', () => {
    for (const role of ['admin', 'assistant'] as const) {
      test(`should have no WCAG violations on the Tratar tab for the ${role}`, async ({
        page,
      }) => {
        await mockApis(page, role, 'cmp_review')
        await openTab(page, 'cmp_review')

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()

        expect(results.violations).toEqual([])
      })
    }
  })

  test.describe('Responsive Layout', () => {
    test('should put the choice and its button on one line on the desktop', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await mockApis(page, 'admin', 'cmp_review')
      const drawer = await openTab(page, 'cmp_review')

      const field = (await drawer.getByLabel('Passar para').boundingBox())!
      const button = (await drawer
        .getByRole('button', { name: 'Passar caso' })
        .boundingBox())!
      expect(Math.abs(field.y - button.y)).toBeLessThan(2)
      expect(button.x).toBeGreaterThan(field.x + field.width)
    })

    test('should stack them on the phone, without scrolling sideways', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page, 'admin', 'cmp_review')
      const drawer = await openTab(page, 'cmp_review')

      const field = (await drawer.getByLabel('Passar para').boundingBox())!
      const button = (await drawer
        .getByRole('button', { name: 'Passar caso' })
        .boundingBox())!
      expect(button.y).toBeGreaterThan(field.y + field.height)
      const overflow = await drawer.evaluate(
        element => element.scrollWidth - element.clientWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
