import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { mockComplaintCounts } from '../helpers/complaintCountsApi'
import { mockComplaintsList } from '../helpers/complaintsApi'
import { E2E_API_URL } from '../helpers/publicBoardApi'

const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }

type Role = 'admin' | 'manager'

const mockApis = async (
  page: Page,
  role: Role = 'admin',
  options: { pageSize?: number } = {}
) => {
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-30T12:00:00Z' },
        user: {
          id: 'usr_ana',
          name: 'Ana Souza',
          email: 'ana@faladoria.org',
          role,
          assignedCities:
            role === 'admin' ? [] : [{ city: 'Varginha', state: 'MG' }],
          mustChangePassword: false,
          credentialExpiresAt: null,
        },
      },
    })
  )
  await mockComplaintCounts(page)
  return mockComplaintsList(page, { asManager: role === 'manager', ...options })
}

const panel = (page: Page) => page.getByRole('tabpanel')
const tab = (page: Page, name: string) =>
  page.getByRole('tab', { name: new RegExp(`^${name}`) })

const open = async (page: Page, path = '/dashboard') => {
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  await page.getByRole('tabpanel').waitFor({ timeout: 15000 })
}

test.describe('Complaints list', () => {
  test.describe('Rendering & Structure', () => {
    test('should list the open folder, newest first, with each case described', async ({
      page,
    }) => {
      await mockApis(page)
      await open(page)

      await expect(tab(page, 'Em aberto')).toHaveAttribute(
        'aria-selected',
        'true'
      )
      const item = panel(page).getByRole('listitem')
      await expect(item).toHaveCount(1)
      await expect(item).toContainText(
        '“Fui na UBS do Centro três vezes e não tem médico”'
      )
      await expect(item).toContainText('Nova mensagem')
      await expect(item).toContainText('Ninguém ainda')
    })

    test('should open the folder named in the address, and keep it on reload', async ({
      page,
    }) => {
      const asked = await mockApis(page)
      await open(page, '/dashboard?situacao=concluidas')

      await expect(tab(page, 'Concluídas')).toHaveAttribute(
        'aria-selected',
        'true'
      )
      await expect(panel(page).getByRole('listitem')).toHaveCount(2)
      await expect(panel(page).getByText('Resolvida')).toBeVisible()
      expect(asked).toContain('?status=resolved&status=unresolved')

      await page.reload({ waitUntil: 'domcontentloaded' })
      await expect(tab(page, 'Concluídas')).toHaveAttribute(
        'aria-selected',
        'true'
      )
    })

    test('should switch folders and write the choice to the address', async ({
      page,
    }) => {
      await mockApis(page)
      await open(page)

      await tab(page, 'Em análise').click()

      await expect(page).toHaveURL(/\?situacao=em-analise$/)
      await expect(panel(page).getByRole('listitem')).toHaveCount(2)
      await expect(
        panel(page).getByText('Falta de pediatra na UBS Jardim Andere')
      ).toBeVisible()
    })

    test('should load the older cases on request', async ({ page }) => {
      await mockApis(page, 'admin', { pageSize: 1 })
      await open(page, '/dashboard?situacao=em-analise')
      await expect(panel(page).getByRole('listitem')).toHaveCount(1)

      await panel(page).getByRole('button', { name: 'Carregar mais' }).click()

      await expect(panel(page).getByRole('listitem')).toHaveCount(2)
      await expect(
        panel(page).getByRole('button', { name: 'Carregar mais' })
      ).toHaveCount(0)
    })

    test('should show the manager only published folders, without the contact', async ({
      page,
    }) => {
      await mockApis(page, 'manager')
      await open(page)

      await expect(page.getByRole('tab')).toHaveText([
        /^Em análise/,
        /^Em andamento/,
        /^Concluídas/,
      ])
      await expect(panel(page)).toContainText('Equipe Faladoria')
      await expect(panel(page)).not.toContainText('Ana Paula')
      await expect(
        page.getByRole('heading', { name: 'O que precisa de você' })
      ).toHaveCount(0)
    })
  })

  test.describe('Accessibility', () => {
    test('should move between folders with the keyboard', async ({ page }) => {
      await mockApis(page)
      await open(page)

      await tab(page, 'Em aberto').focus()
      await page.keyboard.press('ArrowRight')
      await expect(tab(page, 'Em análise')).toBeFocused()
      await expect(tab(page, 'Em análise')).toHaveAttribute(
        'aria-selected',
        'true'
      )

      await page.keyboard.press('End')
      await expect(tab(page, 'Encerradas')).toBeFocused()
      await expect(page).toHaveURL(/situacao=encerradas/)
    })

    test('should keep keyboard focus in the folder: panel, case, then the first one loaded', async ({
      page,
      browserName,
    }) => {
      await mockApis(page, 'admin', { pageSize: 1 })
      await open(page, '/dashboard?situacao=em-analise')
      await expect(panel(page).getByRole('listitem')).toHaveCount(1)

      await tab(page, 'Em análise').focus()
      await page.keyboard.press('Tab')
      await expect(panel(page)).toBeFocused()

      // Safari's Tab skips links and buttons by default, so there the button gets focus directly.
      const loadMore = page.getByRole('button', { name: 'Carregar mais' })
      if (browserName === 'webkit') await loadMore.focus()
      else {
        await page.keyboard.press('Tab')
        await expect(panel(page).getByRole('link')).toBeFocused()
        await page.keyboard.press('Tab')
      }
      await expect(loadMore).toBeFocused()
      await page.keyboard.press('Enter')

      await expect(panel(page).getByRole('listitem').nth(1)).toBeFocused()
    })

    test('should name each tab with its total for screen readers', async ({
      page,
    }) => {
      await mockApis(page)
      await open(page)

      await expect(
        page.getByRole('tab', { name: 'Concluídas 13 casos' })
      ).toBeVisible()
      await expect(page.getByRole('tabpanel')).toHaveAccessibleName(
        'Em aberto 2 casos'
      )
    })

    for (const role of ['admin', 'manager'] as const) {
      for (const [name, viewport] of [
        ['desktop', DESKTOP],
        ['phone', MOBILE],
      ] as const) {
        test(`should have no axe violations in the ${role} list on ${name}`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport)
          await mockApis(page, role)
          await open(page, '/dashboard?situacao=em-analise')
          await expect(panel(page).getByRole('listitem')).toHaveCount(2)

          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze()

          expect(results.violations).toEqual([])
        })
      }
    }
  })

  test.describe('Responsive Layout', () => {
    test('should show a column header and one row per case on desktop', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await mockApis(page)
      await open(page, '/dashboard?situacao=em-analise')

      const rows = panel(page).getByRole('listitem')
      // The panel is on screen before its list: wait for the rows before measuring them.
      await expect(rows).toHaveCount(2)
      const first = rows.first()
      const firstBox = await first.boundingBox()
      const city = await first.getByText('Varginha/MG').boundingBox()
      const title = await first
        .getByText('Falta de pediatra na UBS Jardim Andere')
        .boundingBox()
      expect(city!.x).toBeGreaterThan(title!.x + title!.width)
      expect(firstBox!.height).toBeLessThan(120)
      const header = panel(page).getByText('Recebida', { exact: true })
      await expect(header).toBeVisible()
      expect((await header.boundingBox())!.y).toBeLessThan(firstBox!.y)

      for (const [title, value] of [
        ['Cidade', first.getByText('Varginha/MG')],
        ['Responsável', first.getByRole('definition').nth(1)],
        ['Recebida', first.getByRole('definition').nth(2)],
      ] as const) {
        const heading = panel(page).getByText(title, { exact: true })
        const offset =
          (await heading.boundingBox())!.x - (await value.boundingBox())!.x
        expect(Math.abs(offset), `${title} lines up`).toBeLessThan(1)
      }
    })

    test('should stack each case as a card with visible labels on the phone', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page)
      await open(page, '/dashboard?situacao=em-analise')

      const first = panel(page).getByRole('listitem').first()
      await expect(first.getByText('Cidade:')).toBeVisible()
      await expect(
        panel(page).getByText('Recebida', { exact: true })
      ).toBeHidden()
      const title = await first
        .getByText('Falta de pediatra na UBS Jardim Andere')
        .boundingBox()
      const city = await first.getByText('Varginha/MG').boundingBox()
      expect(city!.y).toBeGreaterThan(title!.y + title!.height)
    })

    test('should scroll the tab bar to a folder opened from the address on the phone', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page)
      await open(page, '/dashboard?situacao=encerradas')
      const bar = await page.getByRole('tablist').boundingBox()

      await expect(async () => {
        const active = await tab(page, 'Encerradas').boundingBox()
        expect(active!.x).toBeGreaterThanOrEqual(bar!.x)
        expect(active!.x + active!.width).toBeLessThanOrEqual(
          bar!.x + bar!.width + 1
        )
      }).toPass()
    })

    test('should keep the page from scrolling sideways on the phone', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await mockApis(page)
      await open(page, '/dashboard?situacao=em-analise')

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
})
