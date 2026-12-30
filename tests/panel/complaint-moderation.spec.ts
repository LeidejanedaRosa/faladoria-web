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
const CASE = '/dashboard/reclamacoes/cmp_open?situacao=em-aberto'
const DRAWER = 'Reclamação de Maria Aparecida'

type Role = 'admin' | 'assistant'

/** The panel around an open case, the lists the form chooses from, and the two actions. Returns
 * the bodies the actions received. */
const mockApis = async (page: Page, role: Role = 'admin') => {
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-31T12:00:00Z' },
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
  await mockComplaintsList(page)
  await mockComplaintDetail(page)
  await page.route(`${E2E_API_URL}/api/complaints/read`, route =>
    route.fulfill({ status: 204 })
  )
  await page.route(`${E2E_API_URL}/api/public/service-areas`, route =>
    route.fulfill({
      json: {
        serviceAreas: [
          { city: 'Três Corações', state: 'MG' },
          { city: 'Varginha', state: 'MG' },
        ],
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/complaint-categories?**`, route =>
    route.fulfill({
      json: {
        categories: [
          {
            id: 'cat_staff',
            name: 'Falta de profissional',
            addedAt: '2026-12-12T15:00:00Z',
            removedAt: null,
          },
        ],
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/occurrence-places?**`, route =>
    route.fulfill({
      json: {
        occurrencePlaces: [
          {
            id: 'place_centro',
            name: 'UBS Centro',
            type: 'ubs',
            neighborhood: 'Centro',
            city: 'Varginha',
            state: 'MG',
            addedAt: '2026-12-12T15:00:00Z',
            removedAt: null,
          },
        ],
      },
    })
  )
  const sent: Record<string, unknown[]> = { approve: [], reject: [] }
  for (const action of ['approve', 'reject'] as const) {
    await page.route(`${E2E_API_URL}/api/complaints/${action}`, route => {
      sent[action].push(route.request().postDataJSON())
      return route.fulfill({ status: 204 })
    })
  }
  return sent
}

const openTab = async (page: Page) => {
  await page.goto(CASE, { waitUntil: 'domcontentloaded' })
  const drawer = page.getByRole('dialog', { name: DRAWER })
  await drawer.getByRole('tab', { name: 'Tratar' }).click()
  await drawer
    .getByRole('heading', { name: 'Publicar o caso' })
    .waitFor({ timeout: 15000 })
  return drawer
}

test.describe('Complaint moderation', () => {
  test.describe('Rendering & Structure', () => {
    test('should publish the case with the texts written and the chosen ids', async ({
      page,
    }) => {
      const sent = await mockApis(page)
      const drawer = await openTab(page)

      await drawer.getByLabel('Título').fill('Falta de médico na UBS Centro')
      await drawer.getByLabel('Relato').fill('A unidade está sem médico.')
      await drawer.getByLabel('Classificação').selectOption('cat_staff')
      await drawer.getByLabel('Local').selectOption('place_centro')
      await drawer.getByRole('button', { name: 'Publicar caso' }).click()

      await expect(drawer.getByText(/Caso publicado/)).toBeFocused()
      expect(sent.approve).toEqual([
        {
          complaintId: 'cmp_open',
          curatedData: {
            title: 'Falta de médico na UBS Centro',
            description: 'A unidade está sem médico.',
            city: 'Varginha',
            state: 'MG',
            categoryId: 'cat_staff',
            occurrencePlaceId: 'place_centro',
          },
        },
      ])
    })

    test('should reject only after the confirmation, with the reason', async ({
      page,
    }) => {
      const sent = await mockApis(page, 'assistant')
      const drawer = await openTab(page)

      await drawer.getByLabel('Justificativa').fill('Não é sobre o SUS.')
      await drawer.getByRole('button', { name: 'Recusar caso' }).click()
      const confirm = page.getByRole('dialog', { name: 'Recusar este caso?' })
      await expect(
        confirm.getByRole('button', { name: 'Voltar' })
      ).toBeFocused()
      expect(sent.reject).toEqual([])

      await confirm.getByRole('button', { name: 'Recusar' }).click()

      await expect(drawer.getByText(/Caso recusado/)).toBeFocused()
      expect(sent.reject).toEqual([
        { complaintId: 'cmp_open', reason: 'Não é sobre o SUS.' },
      ])
    })
  })

  test.describe('Accessibility', () => {
    test('should have no WCAG violations on the Tratar tab, errors included', async ({
      page,
    }) => {
      await mockApis(page)
      const drawer = await openTab(page)
      await drawer.getByRole('button', { name: 'Publicar caso' }).click()
      await expect(drawer.getByLabel('Título')).toBeFocused()

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()

      expect(results.violations).toEqual([])
    })
  })

  test.describe('Responsive Layout', () => {
    test('should put classification and place side by side on the desktop', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await mockApis(page)
      const drawer = await openTab(page)

      const category = (await drawer.getByLabel('Classificação').boundingBox())!
      const place = (await drawer.getByLabel('Local').boundingBox())!
      expect(Math.abs(category.y - place.y)).toBeLessThan(2)
      expect(place.x).toBeGreaterThan(category.x)
    })

    test('should stack the fields on the phone, without scrolling sideways', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page)
      const drawer = await openTab(page)

      const category = (await drawer.getByLabel('Classificação').boundingBox())!
      const place = (await drawer.getByLabel('Local').boundingBox())!
      expect(place.y).toBeGreaterThan(category.y + category.height)
      const overflow = await drawer.evaluate(
        element => element.scrollWidth - element.clientWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
