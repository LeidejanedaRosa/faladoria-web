import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { E2E_API_URL } from '../helpers/publicBoardApi'

const PAGE = '/dashboard/classificacoes'
const MOBILE = { width: 390, height: 844 }

interface Category {
  id: string
  name: string
  addedAt: string
  removedAt: string | null
}

const category = (
  id: string,
  name: string,
  removedAt: string | null = null
): Category => ({ id, name, addedAt: '2026-12-12T15:00:00.000Z', removedAt })

const user = (role: 'admin' | 'assistant') => ({
  id: 'usr_carla',
  name: 'Carla Dias',
  email: 'carla@faladoria.org',
  role,
  assignedCities: [],
  mustChangePassword: false,
  credentialExpiresAt: null,
})

/** The session and the classification routes, with state. */
const mockApis = async (
  page: Page,
  { role = 'admin' }: { role?: 'admin' | 'assistant' } = {}
) => {
  const lists = {
    active: [
      category('cat_waiting', 'Demora no atendimento'),
      category('cat_medicine', 'Falta de medicamento'),
    ],
    removed: [category('cat_others', 'Outros', '2026-12-22T18:00:00.000Z')],
  }
  const sent: Record<string, string>[] = []
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-30T12:00:00Z' },
        user: user(role),
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/complaint-categories**`, route => {
    const url = new URL(route.request().url())
    if (route.request().method() === 'GET') {
      const status =
        url.searchParams.get('status') === 'removed' ? 'removed' : 'active'
      return route.fulfill({ json: { categories: lists[status] } })
    }
    const body = route.request().postDataJSON() as Record<string, string>
    sent.push(body)
    if (url.pathname.endsWith('/remove')) {
      const index = lists.active.findIndex(item => item.id === body.categoryId)
      // An unknown id is refused, as the API does: splice(-1) would remove the last one instead.
      if (index < 0) {
        return route.fulfill({
          status: 404,
          json: {
            statusCode: 404,
            code: 'COMPLAINT_CATEGORY_NOT_FOUND',
            message: 'x',
          },
        })
      }
      const [removed] = lists.active.splice(index, 1)
      lists.removed.push({ ...removed, removedAt: '2026-12-29T12:00:00.000Z' })
    } else if (url.pathname.endsWith('/rename')) {
      lists.active.find(item => item.id === body.categoryId)!.name = body.name
    } else if (url.pathname === '/api/complaint-categories') {
      lists.active.push(category(`cat_${body.name}`, body.name))
    }
    return route.fulfill({ json: { categoryId: 'cat_1' } })
  })
  return sent
}

const openPage = async (
  page: Page,
  options?: Parameters<typeof mockApis>[1]
) => {
  const sent = await mockApis(page, options)
  await page.goto(PAGE, { waitUntil: 'domcontentloaded' })
  await page.locator('h1').waitFor({ timeout: 15000 })
  return sent
}

const nameField = (page: Page) =>
  page.getByRole('textbox', { name: 'Nome da classificação' })

test.describe('Categories page', () => {
  test.describe('Rendering & Structure', () => {
    test('should list the classifications in force under a single h1', async ({
      page,
    }) => {
      await openPage(page)

      await expect(page.locator('h1')).toHaveText('Classificações')
      await expect(
        page.getByText('Falta de medicamento', { exact: true })
      ).toBeVisible()
      await expect(
        page.getByRole('link', { name: 'Ativas (2)' })
      ).toHaveAttribute('aria-current', 'true')
    })

    test('should be in the settings menu of the administration', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      await openPage(page)

      await expect(
        page
          .getByRole('complementary')
          .getByRole('link', { name: 'Classificações' })
      ).toHaveAttribute('aria-current', 'page')
    })

    test('should tell another role the page is not for them', async ({
      page,
    }) => {
      await mockApis(page, { role: 'assistant' })
      await page.goto(PAGE, { waitUntil: 'domcontentloaded' })

      await expect(page.locator('h1')).toHaveText('Acesso restrito')
      await expect(
        page.getByRole('link', { name: 'Classificações' })
      ).toHaveCount(0)
    })
  })

  test.describe('Accessibility', () => {
    const expectNoViolations = async (page: Page) => {
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(results.violations).toEqual([])
    }

    test('should have no axe violations on the list', async ({ page }) => {
      await openPage(page)
      await expect(
        page.getByText('Falta de medicamento', { exact: true })
      ).toBeVisible()

      await expectNoViolations(page)
    })

    test('should have no axe violations while renaming and with the dialog open', async ({
      page,
    }) => {
      await openPage(page)
      await page
        .getByRole('button', { name: 'Renomear “Falta de medicamento”' })
        .click()
      await expect(
        page.getByRole('textbox', { name: 'Novo nome' })
      ).toBeFocused()
      await expectNoViolations(page)

      await page.getByRole('button', { name: 'Cancelar' }).click()
      await page
        .getByRole('button', { name: 'Remover “Demora no atendimento”' })
        .click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoViolations(page)
    })

    test('should add a classification with the keyboard only', async ({
      page,
    }) => {
      const sent = await openPage(page)

      await nameField(page).focus()
      await page.keyboard.type('Falta de vacina')
      await page.keyboard.press('Enter')

      await expect(
        page.getByRole('status').filter({ hasText: 'adicionada' })
      ).toHaveText('“Falta de vacina” foi adicionada à lista.')
      await expect(nameField(page)).toBeFocused()
      await expect(nameField(page)).toHaveValue('')
      expect(sent).toEqual([{ name: 'Falta de vacina' }])
    })

    test('should rename in the row and give focus back to "Renomear"', async ({
      page,
    }) => {
      const sent = await openPage(page)
      await page
        .getByRole('button', { name: 'Renomear “Falta de medicamento”' })
        .click()

      const field = page.getByRole('textbox', { name: 'Novo nome' })
      await field.fill('Falta de remédio')
      await field.press('Enter')

      await expect(
        page.getByRole('button', { name: 'Renomear “Falta de remédio”' })
      ).toBeFocused()
      expect(sent).toEqual([
        { categoryId: 'cat_medicine', name: 'Falta de remédio' },
      ])
    })

    test('should remove a classification and move focus to the list heading', async ({
      page,
    }) => {
      const sent = await openPage(page)
      await page
        .getByRole('button', { name: 'Remover “Falta de medicamento”' })
        .click()

      await page.getByRole('button', { name: 'Remover classificação' }).click()

      await expect(
        page.getByRole('heading', { name: 'Lista de classificações' })
      ).toBeFocused()
      await expect(
        page.getByText('“Falta de medicamento” foi removida da lista.')
      ).toBeVisible()
      await expect(
        page.getByRole('link', { name: 'Removidas (2)' })
      ).toBeVisible()
      expect(sent).toEqual([{ categoryId: 'cat_medicine' }])
    })
  })

  test.describe('Responsive Layout', () => {
    test('should stack the buttons under the name on mobile, with 48px targets', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await openPage(page)

      const name = (await page
        .getByText('Falta de medicamento', { exact: true })
        .boundingBox())!
      const rename = (await page
        .getByRole('button', { name: 'Renomear “Falta de medicamento”' })
        .boundingBox())!

      expect(rename.y).toBeGreaterThan(name.y + name.height)
      expect(rename.height).toBeGreaterThanOrEqual(48)
    })

    test('should keep a long name inside the screen on mobile', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await openPage(page)
      // One word longer than the phone's width: spaces alone would let any name wrap.
      const long =
        'Atendimento de pneumoultramicroscopicossilicovulcanoconiótico na rede municipal'
      await nameField(page).fill(long)
      await page
        .getByRole('button', { name: 'Adicionar classificação' })
        .click()

      const row = (await page
        .getByRole('listitem')
        .filter({ hasText: long })
        .boundingBox())!
      expect(row.x + row.width).toBeLessThanOrEqual(MOBILE.width)
      // The row keeps its width even when the text spills out of it: the text must wrap, and the
      // page must not scroll sideways.
      const name = page.getByText(long, { exact: true })
      expect(
        await name.evaluate(
          element => element.scrollWidth <= element.clientWidth
        )
      ).toBe(true)
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth
        )
      ).toBe(true)
    })
  })
})
