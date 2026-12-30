import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { COMPLAINTS, mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const MOBILE = { width: 390, height: 844 }
const CASE_ID = 'cmp_review'

type Role = 'admin' | 'manager'

const STATUS_ROUTES = {
  'start-progress': 'inProgress',
  'mark-unresolved': 'unresolved',
  resolve: 'resolved',
} as const

/** The panel around one case in progress, whose status follows each change. Returns the bodies
 * the changes received, by route. */
const mockApis = async (page: Page, role: Role) => {
  const found = COMPLAINTS.find(complaint => complaint.id === CASE_ID)!
  const team = {
    rawMessage: 'meu filho precisa de pediatra e nao tem',
    phone: '5535999990000',
    informedLocation: { city: 'Varginha', state: 'MG' },
  }
  const state: Record<string, unknown> = {
    ...(role === 'admin' ? team : {}),
    timeline: [],
    ...found,
    ...(role === 'manager'
      ? {
          contactName: undefined,
          publicMessageHandling: 'replacedByStandardText',
        }
      : {}),
    status: 'inProgress',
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
          id: role === 'admin' ? 'usr_me' : 'usr_gil',
          name: role === 'admin' ? 'Bia Rocha' : 'Gil Matos',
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
  await mockComplaintsList(page, { asManager: role === 'manager' })
  await page.route(`${E2E_API_URL}/api/complaints/${CASE_ID}`, route =>
    route.fulfill({ json: state })
  )
  await page.route(`${E2E_API_URL}/api/complaints/read`, route =>
    route.fulfill({ status: 204 })
  )
  await page.route(`${E2E_API_URL}/api/users`, route =>
    route.fulfill({ json: [] })
  )
  const sent: Record<string, unknown[]> = {}
  for (const [path, status] of Object.entries(STATUS_ROUTES)) {
    sent[path] = []
    await page.route(`${E2E_API_URL}/api/complaints/${path}`, route => {
      sent[path].push(route.request().postDataJSON())
      state.status = status
      return route.fulfill({ status: 204 })
    })
  }
  return sent
}

const openTab = async (page: Page) => {
  await page.goto(`/dashboard/reclamacoes/${CASE_ID}?situacao=em-andamento`, {
    waitUntil: 'domcontentloaded',
  })
  const drawer = page.getByRole('dialog').first()
  await drawer.getByRole('tab', { name: 'Tratar' }).click()
  await drawer
    .getByRole('heading', { name: 'Mudar a situação' })
    .waitFor({ timeout: 15000 })
  return drawer
}

test.describe('Complaint status change', () => {
  test.describe('Rendering & Structure', () => {
    test('should resolve a case only after asking, and say it is done', async ({
      page,
    }) => {
      const sent = await mockApis(page, 'admin')
      const drawer = await openTab(page)

      await drawer.getByRole('radio', { name: /^Resolvida/ }).check()
      await drawer
        .getByRole('textbox', { name: 'Mensagem para o quadro público' })
        .fill('Consulta marcada na UBS.')
      await drawer.getByRole('button', { name: 'Mudar a situação' }).click()

      const question = page.getByRole('dialog', {
        name: 'Marcar o caso como resolvido?',
      })
      await expect(question).toBeVisible()
      expect(sent.resolve).toEqual([])
      await question
        .getByRole('button', { name: 'Marcar como resolvida' })
        .click()

      await expect(
        drawer.getByText(/^Situação alterada para Resolvida\./)
      ).toBeFocused()
      expect(sent.resolve).toEqual([
        { complaintId: CASE_ID, publicMessage: 'Consulta marcada na UBS.' },
      ])
      await expect(drawer.getByRole('radio')).toHaveCount(0)
    })

    test('should give the manager a "Tratar" tab, and warn on a case in secrecy', async ({
      page,
    }) => {
      const sent = await mockApis(page, 'manager')
      const drawer = await openTab(page)

      await expect(drawer.getByRole('tab')).toHaveText(['Resumo', 'Tratar'])
      await expect(drawer.getByText(/A pessoa pediu sigilo/)).toBeVisible()
      await drawer.getByRole('radio', { name: /^Sem solução/ }).check()
      await drawer
        .getByRole('textbox', { name: 'Mensagem sobre a mudança' })
        .fill('Sem retorno da unidade.')
      await drawer.getByRole('button', { name: 'Mudar a situação' }).click()

      await expect(
        drawer.getByText(/a sua mensagem ficou para a equipe/)
      ).toBeFocused()
      expect(sent['mark-unresolved']).toEqual([
        { complaintId: CASE_ID, publicMessage: 'Sem retorno da unidade.' },
      ])
    })
  })

  test.describe('Accessibility', () => {
    for (const role of ['admin', 'manager'] as const) {
      test(`should have no WCAG violations on the Tratar tab for the ${role}`, async ({
        page,
      }) => {
        await mockApis(page, role)
        const drawer = await openTab(page)
        // The errors too: every field marked, and still nothing for axe to flag.
        await drawer.getByRole('button', { name: 'Mudar a situação' }).click()
        await expect(drawer.getByText('Escolha a nova situação.')).toBeVisible()

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()

        expect(results.violations).toEqual([])
      })
    }

    test('should move between the choices with the arrow keys, as one group', async ({
      page,
    }) => {
      await mockApis(page, 'admin')
      const drawer = await openTab(page)

      const first = drawer.getByRole('radio', { name: /^Sem solução/ })
      await first.focus()
      await page.keyboard.press('Space')
      await page.keyboard.press('ArrowDown')

      await expect(
        drawer.getByRole('radio', { name: /^Resolvida/ })
      ).toBeChecked()
      await expect(
        drawer.getByRole('group', { name: 'Nova situação' })
      ).toBeVisible()
    })
  })

  test.describe('Responsive Layout', () => {
    test('should give each choice a touch target, without scrolling sideways', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page, 'admin')
      const drawer = await openTab(page)

      for (const name of [/^Sem solução/, /^Resolvida/]) {
        const choice = (await drawer
          .locator('label')
          .filter({ has: page.getByRole('radio', { name }) })
          .boundingBox())!
        expect(choice.height).toBeGreaterThanOrEqual(48)
      }
      const overflow = await drawer.evaluate(
        element => element.scrollWidth - element.clientWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
