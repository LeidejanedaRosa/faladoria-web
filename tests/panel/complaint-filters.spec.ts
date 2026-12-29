import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }

const area = (city: string, state: string) => ({
  id: `sa_${city.toLowerCase()}`,
  city,
  state,
  addedAt: '2026-10-01T13:00:00.000Z',
  removedAt: null,
})

const member = (id: string, name: string, status = 'active') => ({
  id,
  name,
  email: `${id.slice(4)}@faladoria.org`,
  role: 'assistant',
  assignedCities: [],
  status,
  assignedComplaintCount: 0,
})

/** Signs the admin in, answers the lists the filters read (cities and team) and returns the
 * queries the list and the counts sent. */
const openAsAdmin = async (page: Page, path = '/dashboard') => {
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-30T12:00:00Z' },
        user: {
          id: 'usr_ana',
          name: 'Ana Souza',
          email: 'ana@faladoria.org',
          role: 'admin',
          assignedCities: [],
          mustChangePassword: false,
          credentialExpiresAt: null,
        },
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/service-areas**`, route =>
    route.fulfill({
      json: {
        serviceAreas: [
          area('Varginha', 'MG'),
          area('Alfenas', 'MG'),
          area('Campinas', 'SP'),
        ],
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/users`, route =>
    route.fulfill({
      json: [
        member('usr_lu', 'Luana Prado'),
        member('usr_rui', 'Rui Lima', 'deactivated'),
      ],
    })
  )
  const counts = await mockComplaintCounts(page)
  const list = await mockComplaintsList(page)
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  await page.getByRole('tabpanel').waitFor({ timeout: 15000 })
  return { counts, list }
}

const field = (page: Page, name: string) => page.getByRole('combobox', { name })
const tab = (page: Page, name: string) =>
  page.getByRole('tab', { name: new RegExp(`^${name}`) })

test.describe('Complaint filters', () => {
  test.describe('Rendering & Structure', () => {
    test.use({ viewport: DESKTOP })

    test('should narrow the list and the counts to a place, kept in the address', async ({
      page,
    }) => {
      const asked = await openAsAdmin(page)
      await expect(field(page, 'Cidade')).toBeDisabled()

      await field(page, 'Estado').selectOption('MG')
      await field(page, 'Cidade').selectOption('Varginha')

      await expect(page).toHaveURL(/estado=MG&cidade=Varginha/)
      await expect
        .poll(() => asked.list)
        .toContain('?status=open&state=MG&city=Varginha')
      await expect.poll(() => asked.counts).toContain('?state=MG&city=Varginha')

      await page.reload({ waitUntil: 'domcontentloaded' })
      await expect(field(page, 'Cidade')).toHaveValue('Varginha')
    })

    test('should clear the city when the state changes, and clear everything at once', async ({
      page,
    }) => {
      await openAsAdmin(page, '/dashboard?estado=MG&cidade=Varginha')

      await field(page, 'Estado').selectOption('SP')
      await expect(field(page, 'Cidade')).toHaveValue('')

      await page.getByRole('button', { name: 'Limpar filtros' }).click()
      await expect(page).toHaveURL(/\/dashboard$/)
      await expect(field(page, 'Estado')).toHaveValue('')
    })

    test('should ask for an assignee by id, hiding the folder numbers that count everyone', async ({
      page,
    }) => {
      const asked = await openAsAdmin(page)
      await expect(tab(page, 'Em aberto')).toHaveAccessibleName(/\d/)

      await field(page, 'Responsável').selectOption({ label: 'Comigo' })

      await expect
        .poll(() => asked.list)
        .toContain('?status=open&assignment=mine')
      await expect(tab(page, 'Em aberto')).not.toHaveAccessibleName(/\d/)
      await expect(
        page.getByText('Os números das pastas não aparecem')
      ).toBeVisible()
      await expect(
        field(page, 'Responsável').getByRole('option', {
          name: 'Rui Lima (conta desativada)',
        })
      ).toHaveCount(1)
    })
  })

  test.describe('Accessibility', () => {
    test.use({ viewport: DESKTOP })

    test('should have no axe violations with filters applied', async ({
      page,
    }) => {
      await openAsAdmin(page, '/dashboard?estado=MG&responsavel=comigo')

      const results = await new AxeBuilder({ page })
        .include('[role="search"]')
        .analyze()
      expect(results.violations).toEqual([])
    })
  })

  test.describe('Responsive Layout', () => {
    test('should keep the fields in one row on desktop, without the toggle', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await openAsAdmin(page)

      await expect(page.getByRole('button', { name: 'Filtrar' })).toBeHidden()
      const state = await field(page, 'Estado').boundingBox()
      const assignee = await field(page, 'Responsável').boundingBox()
      expect(Math.round(state!.y)).toBe(Math.round(assignee!.y))
    })

    test('should fold the fields behind a toggle on the phone, counting what is applied', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await openAsAdmin(page, '/dashboard?estado=MG')

      const toggle = page.getByRole('button', { name: 'Filtrar (1)' })
      await expect(toggle).toHaveAttribute('aria-expanded', 'false')
      await expect(field(page, 'Estado')).toBeHidden()

      await toggle.click()

      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await expect(field(page, 'Estado')).toBeVisible()
      const box = await toggle.boundingBox()
      expect(box!.height).toBeGreaterThanOrEqual(44)
    })
  })
})
