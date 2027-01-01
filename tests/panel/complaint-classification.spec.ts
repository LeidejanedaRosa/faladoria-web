import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { COMPLAINTS, mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const MOBILE = { width: 390, height: 844 }
const CASE_ID = 'cmp_review'

const CATEGORIES = [
  { id: 'cat_staff', name: 'Falta de profissional' },
  { id: 'cat_wait', name: 'Demora no atendimento' },
]
const PLACES = [
  { id: 'place_centro', name: 'UBS Centro', type: 'ubs' },
  { id: 'place_regional', name: 'Hospital Regional', type: 'hospital' },
]

/** The panel around one published case, whose curation follows each correction. Returns the
 * bodies the corrections received. */
const mockApis = async (page: Page, status = 'inProgress') => {
  const found = COMPLAINTS.find(complaint => complaint.id === CASE_ID)!
  const state: Record<string, unknown> = {
    rawMessage: 'meu filho precisa de pediatra e nao tem',
    phone: '5535999990000',
    informedLocation: { city: 'Varginha', state: 'MG' },
    timeline: [],
    ...found,
    status,
    isUnread: false,
    isAnonymous: false,
    curatedData: {
      title: 'Falta de pediatra na UBS Centro',
      description: 'A unidade está sem pediatra há três semanas.',
      city: 'Varginha',
      state: 'MG',
      categoryId: 'cat_staff',
      category: 'Falta de profissional',
      occurrencePlaceId: 'place_centro',
      occurrencePlace: 'UBS Centro',
    },
  }
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2027-01-31T12:00:00Z' },
        user: {
          id: 'usr_me',
          name: 'Bia Rocha',
          email: 'eu@faladoria.org',
          role: 'admin',
          assignedCities: [],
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
  await page.route(`${E2E_API_URL}/api/public/service-areas`, route =>
    route.fulfill({
      json: { serviceAreas: [{ city: 'Varginha', state: 'MG' }] },
    })
  )
  await page.route(`${E2E_API_URL}/api/complaint-categories?**`, route =>
    route.fulfill({
      json: {
        categories: CATEGORIES.map(category => ({
          ...category,
          addedAt: '2026-12-12T15:00:00Z',
          removedAt: null,
        })),
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/occurrence-places?**`, route =>
    route.fulfill({
      json: {
        occurrencePlaces: PLACES.map(place => ({
          ...place,
          neighborhood: null,
          city: 'Varginha',
          state: 'MG',
          addedAt: '2026-12-12T15:00:00Z',
          removedAt: null,
        })),
      },
    })
  )
  const sent: unknown[] = []
  await page.route(
    `${E2E_API_URL}/api/complaints/update-curated-data`,
    route => {
      const body = route.request().postDataJSON() as {
        curatedData: { categoryId: string; occurrencePlaceId: string }
      }
      sent.push(body)
      state.curatedData = {
        ...body.curatedData,
        category: CATEGORIES.find(
          ({ id }) => id === body.curatedData.categoryId
        )?.name,
        occurrencePlace: PLACES.find(
          ({ id }) => id === body.curatedData.occurrencePlaceId
        )?.name,
      }
      return route.fulfill({ status: 204 })
    }
  )
  return sent
}

const openTab = async (page: Page, folder = 'em-andamento') => {
  await page.goto(`/dashboard/reclamacoes/${CASE_ID}?situacao=${folder}`, {
    waitUntil: 'domcontentloaded',
  })
  const drawer = page.getByRole('dialog').first()
  await drawer.getByRole('tab', { name: 'Tratar' }).click()
  await drawer
    .getByRole('button', { name: 'Corrigir a classificação' })
    .waitFor({ timeout: 15000 })
  return drawer
}

/** The form, once its lists arrived and the published choices are back in their fields. */
const openForm = async (page: Page, folder?: string) => {
  const drawer = await openTab(page, folder)
  await drawer.getByRole('button', { name: 'Corrigir a classificação' }).click()
  await expect(drawer.getByRole('combobox', { name: 'Local' })).toHaveValue(
    'place_centro'
  )
  return drawer
}

test.describe('Complaint classification correction', () => {
  test.describe('Rendering & Structure', () => {
    test('should correct the classification, and show the corrected one', async ({
      page,
    }) => {
      const sent = await mockApis(page)
      const drawer = await openForm(page)

      await expect(
        drawer.getByRole('textbox', { name: 'Título' })
      ).toBeFocused()
      await drawer
        .getByRole('combobox', { name: 'Classificação' })
        .selectOption({ label: 'Demora no atendimento' })
      await drawer.getByRole('button', { name: 'Salvar correção' }).click()

      await expect(drawer.getByText(/^Classificação corrigida\./)).toBeFocused()
      expect(sent).toEqual([
        {
          complaintId: CASE_ID,
          curatedData: {
            title: 'Falta de pediatra na UBS Centro',
            description: 'A unidade está sem pediatra há três semanas.',
            city: 'Varginha',
            state: 'MG',
            categoryId: 'cat_wait',
            occurrencePlaceId: 'place_centro',
          },
        },
      ])
      await expect(
        drawer.getByRole('region', { name: 'Classificação' })
      ).toContainText('Demora no atendimento')
    })

    test('should keep the correction on a resolved case', async ({ page }) => {
      await mockApis(page, 'resolved')
      const drawer = await openTab(page, 'concluidas')

      await expect(
        drawer.getByRole('heading', { name: 'Notas internas' })
      ).toBeVisible()
      await expect(
        drawer.getByRole('heading', { name: 'Mudar a situação' })
      ).toHaveCount(0)
    })
  })

  test.describe('Accessibility', () => {
    test('should have no WCAG violations with the form open', async ({
      page,
    }) => {
      await mockApis(page)
      await openForm(page)

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()

      expect(results.violations).toEqual([])
    })

    test('should give the focus back to the button on a cancel', async ({
      page,
    }) => {
      await mockApis(page)
      const drawer = await openForm(page)

      await drawer.getByRole('button', { name: 'Cancelar' }).click()

      await expect(
        drawer.getByRole('button', { name: 'Corrigir a classificação' })
      ).toBeFocused()
    })
  })

  test.describe('Responsive Layout', () => {
    test('should give the buttons a touch target, without scrolling sideways', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page)
      const drawer = await openForm(page)

      for (const name of ['Salvar correção', 'Cancelar']) {
        const box = (await drawer.getByRole('button', { name }).boundingBox())!
        expect(box.height).toBeGreaterThanOrEqual(48)
      }
      const overflow = await drawer.evaluate(
        element => element.scrollWidth - element.clientWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
