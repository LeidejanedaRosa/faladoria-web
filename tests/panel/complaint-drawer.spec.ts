import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import {
  mockComplaintDetail,
  mockComplaintsList,
} from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }
const LIST = '/dashboard?situacao=em-analise'
const CASE = '/dashboard/reclamacoes/cmp_review?situacao=em-analise'
const TITLE = 'Falta de pediatra na UBS Jardim Andere'

type Role = 'assistant' | 'manager'

const mockApis = async (page: Page, role: Role = 'assistant') => {
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-30T12:00:00Z' },
        user: {
          id: 'usr_me',
          name: 'Bia Rocha',
          email: 'bia@faladoria.org',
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
  await mockComplaintDetail(page, { asManager: role === 'manager' })
}

const goTo = (page: Page, path: string) =>
  page.goto(path, { waitUntil: 'domcontentloaded' })

const drawer = (page: Page, name = TITLE) => page.getByRole('dialog', { name })
const caseLink = (page: Page) =>
  page.getByRole('tabpanel').getByRole('link', { name: TITLE })

test.describe('Complaint drawer', () => {
  test.describe('Rendering & Structure', () => {
    test('should open from anywhere on the row, and Back should close it', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await mockApis(page)
      await goTo(page, LIST)

      // The city, far from the title: the link covers the whole row.
      const row = page.getByRole('listitem').filter({ hasText: TITLE })
      const city = (await row.getByText('Varginha/MG').boundingBox())!
      await page.mouse.click(city.x + 5, city.y + 5)

      await expect(drawer(page)).toBeVisible()
      await expect(page).toHaveURL(new RegExp(`${CASE.replace('?', '\\?')}$`))
      await expect(drawer(page)).toContainText('(35) 99999-0000')

      await page.goBack()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page).toHaveURL(/\/dashboard\?situacao=em-analise$/)
    })

    test('should open from a shared link, over its folder, and close onto it', async ({
      page,
    }) => {
      await mockApis(page)
      await goTo(page, CASE)

      await expect(drawer(page)).toBeVisible()
      await page.getByRole('button', { name: 'Fechar reclamação' }).click()

      await expect(page).toHaveURL(/\/dashboard\?situacao=em-analise$/)
      await expect(caseLink(page)).toBeVisible()
    })

    test('should show the manager the published case, without the contact', async ({
      page,
    }) => {
      await mockApis(page, 'manager')
      await goTo(page, CASE)

      await expect(drawer(page)).toContainText('Pedimos prioridade')
      await expect(drawer(page)).toContainText('Nome não liberado')
      await expect(drawer(page)).not.toContainText('Ana Paula')
      await expect(drawer(page)).not.toContainText('99999-0000')
    })

    test('should say when the address leads to no case', async ({ page }) => {
      await mockApis(page)
      await goTo(page, '/dashboard/reclamacoes/cmp_gone')

      await expect(drawer(page, 'Reclamação não disponível')).toContainText(
        'Não encontramos esta reclamação'
      )
    })
  })

  test.describe('Another person signs in on another tab', () => {
    test('should show nothing the first person loaded, not even while the case reloads', async ({
      page,
    }) => {
      await mockApis(page)
      await goTo(page, CASE)
      await expect(drawer(page)).toContainText('(35) 99999-0000')

      // From here on the shared cookie is the manager's, and the case takes long to answer.
      await mockApis(page, 'manager')
      await page.route(`${E2E_API_URL}/api/complaints/cmp_review`, () => {
        // Never answers: what is on screen now came from the cache, or from nowhere.
      })
      await page.evaluate(() =>
        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
      )

      await expect(
        page.getByRole('dialog').getByText('Carregando a reclamação')
      ).toBeAttached()
      await expect(page.locator('body')).not.toContainText('99999-0000')
      await expect(page.locator('body')).not.toContainText('Ana Paula')
    })
  })

  test.describe('Accessibility', () => {
    test('should open with the keyboard and give the focus back on Escape', async ({
      page,
    }) => {
      await mockApis(page)
      await goTo(page, LIST)
      await caseLink(page).focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('heading', { name: TITLE })).toBeFocused()

      await page.keyboard.press('Escape')

      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(caseLink(page)).toBeFocused()
    })

    for (const role of ['assistant', 'manager'] as const) {
      test(`should have no axe violations for the ${role}`, async ({
        page,
      }) => {
        await mockApis(page, role)
        await goTo(page, CASE)
        await expect(drawer(page)).toContainText('Falta de profissional')

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()

        expect(results.violations).toEqual([])
      })
    }
  })

  test.describe('Responsive Layout', () => {
    test('should take 720px of the desktop, and the whole phone without scrolling sideways', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await mockApis(page)
      await goTo(page, CASE)
      await expect(drawer(page)).toHaveCSS('width', '720px')

      await page.setViewportSize(MOBILE)
      await expect(drawer(page)).toHaveCSS('width', `${MOBILE.width}px`)
      const overflow = await drawer(page).evaluate(
        element => element.scrollWidth - element.clientWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
