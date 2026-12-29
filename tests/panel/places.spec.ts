import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

import { E2E_API_URL } from '../helpers/publicBoardApi'

const PAGE = '/dashboard/locais'
const VARGINHA_PAGE = `${PAGE}?estado=MG&cidade=Varginha`
const MOBILE = { width: 390, height: 844 }
const DESKTOP = { width: 1440, height: 900 }

interface Place {
  id: string
  name: string
  type: string
  neighborhood: string | null
  city: string
  state: string
  addedAt: string
  removedAt: string | null
}

const place = (
  id: string,
  name: string,
  { city = 'Varginha', removedAt = null as string | null } = {}
): Place => ({
  id,
  name,
  type: 'hospital',
  neighborhood: 'Centro',
  city,
  state: 'MG',
  addedAt: '2026-12-12T15:00:00.000Z',
  removedAt,
})

const area = (id: string, city: string) => ({
  id,
  city,
  state: 'MG',
  addedAt: '2026-10-01T13:00:00.000Z',
  removedAt: null,
})

const user = (role: 'admin' | 'assistant') => ({
  id: 'usr_carla',
  name: 'Carla Dias',
  email: 'carla@faladoria.org',
  role,
  assignedCities: [],
  mustChangePassword: false,
  credentialExpiresAt: null,
})

const notFound = {
  status: 404,
  json: { statusCode: 404, code: 'OCCURRENCE_PLACE_NOT_FOUND', message: 'x' },
}

/** The session, the served cities and the place routes, with state. */
const mockApis = async (
  page: Page,
  { role = 'admin' }: { role?: 'admin' | 'assistant' } = {}
) => {
  const places = [
    place('place_regional', 'Hospital Regional'),
    place('place_upa', 'UPA 24h Varginha'),
    place('place_pharmacy', 'Farmácia Antiga', {
      removedAt: '2026-12-22T18:00:00.000Z',
    }),
    place('place_santa_casa', 'Santa Casa de Alfenas', { city: 'Alfenas' }),
  ]
  const sent: Record<string, string>[] = []
  await page.route(`${E2E_API_URL}/api/auth/get-session`, route =>
    route.fulfill({
      json: {
        session: { expiresAt: '2026-12-30T12:00:00Z' },
        user: user(role),
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/service-areas**`, route =>
    route.fulfill({
      json: {
        serviceAreas: [
          area('sa_varginha', 'Varginha'),
          area('sa_alfenas', 'Alfenas'),
        ],
      },
    })
  )
  await page.route(`${E2E_API_URL}/api/occurrence-places**`, route => {
    const url = new URL(route.request().url())
    const query = url.searchParams
    if (route.request().method() === 'GET') {
      const removed = query.get('status') === 'removed'
      return route.fulfill({
        json: {
          occurrencePlaces: places.filter(
            item =>
              item.state === query.get('state') &&
              item.city === query.get('city') &&
              Boolean(item.removedAt) === removed
          ),
        },
      })
    }
    const body = route.request().postDataJSON() as Record<string, string>
    sent.push(body)
    if (url.pathname === '/api/occurrence-places') {
      places.push({
        ...place(`place_${body.name}`, body.name, { city: body.city }),
        type: body.type,
        neighborhood: body.neighborhood || null,
      })
      return route.fulfill({ json: { occurrencePlaceId: 'place_1' } })
    }
    // An unknown id is refused, as the API does: a wrong id must not change another place.
    const target = places.find(item => item.id === body.occurrencePlaceId)
    if (!target) return route.fulfill(notFound)
    if (url.pathname.endsWith('/remove')) {
      target.removedAt = '2026-12-29T12:00:00.000Z'
    } else if (url.pathname.endsWith('/update')) {
      Object.assign(target, {
        name: body.name,
        type: body.type,
        neighborhood: body.neighborhood || null,
      })
    }
    return route.fulfill({ json: { occurrencePlaceId: target.id } })
  })
  return sent
}

const openPage = async (
  page: Page,
  {
    url = VARGINHA_PAGE,
    ...options
  }: { url?: string } & Parameters<typeof mockApis>[1] = {}
) => {
  const sent = await mockApis(page, options)
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.locator('h1').waitFor({ timeout: 15000 })
  return sent
}

const addForm = (page: Page) =>
  page.locator('form').filter({
    has: page.getByRole('button', { name: 'Adicionar local' }),
  })
const nameField = (page: Page) =>
  addForm(page).getByRole('textbox', { name: 'Nome do local' })

test.describe('Places page', () => {
  test.describe('Rendering & Structure', () => {
    test('should list the places of the city in the address under a single h1', async ({
      page,
    }) => {
      await openPage(page)

      await expect(page.locator('h1')).toHaveText('Locais de atendimento')
      await expect(
        page.getByRole('heading', { name: 'Locais de Varginha (MG)' })
      ).toBeVisible()
      await expect(
        page.getByText('Hospital Regional', { exact: true })
      ).toBeVisible()
      await expect(page.getByText('Santa Casa de Alfenas')).toHaveCount(0)
      await expect(
        page.getByRole('link', { name: 'Ativos (2)' })
      ).toHaveAttribute('aria-current', 'true')
    })

    test('should switch to the city chosen and keep it in the address', async ({
      page,
    }) => {
      await openPage(page)

      await page
        .getByRole('combobox', { name: 'Cidade' })
        .selectOption({ label: 'Alfenas (MG)' })

      await expect(page.getByText('Santa Casa de Alfenas')).toBeVisible()
      await expect(page).toHaveURL(/\?estado=MG&cidade=Alfenas$/)
    })

    test('should keep the city when opening the removed list', async ({
      page,
    }) => {
      await openPage(page)

      await page.getByRole('link', { name: 'Removidos (1)' }).click()

      await expect(page.getByText('Farmácia Antiga')).toBeVisible()
      await expect(
        page.getByRole('heading', { name: 'Locais de Varginha (MG)' })
      ).toBeVisible()
      await expect(page).toHaveURL(
        /\?estado=MG&cidade=Varginha&situacao=removidas$/
      )
    })

    test('should be in the settings menu of the administration', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await openPage(page)

      await expect(
        page
          .getByRole('complementary')
          .getByRole('link', { name: 'Locais de atendimento' })
      ).toHaveAttribute('aria-current', 'page')
    })

    test('should tell another role the page is not for them', async ({
      page,
    }) => {
      await mockApis(page, { role: 'assistant' })
      await page.goto(PAGE, { waitUntil: 'domcontentloaded' })

      await expect(page.locator('h1')).toHaveText('Acesso restrito')
      await expect(
        page.getByRole('link', { name: 'Locais de atendimento' })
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

    test('should have no axe violations on the list and with the field errors', async ({
      page,
    }) => {
      await openPage(page)
      await expect(
        page.getByText('Hospital Regional', { exact: true })
      ).toBeVisible()
      await expectNoViolations(page)

      await page.getByRole('button', { name: 'Adicionar local' }).click()
      await expect(page.getByText('Escolha o tipo do local.')).toBeVisible()
      await expectNoViolations(page)
    })

    test('should have no axe violations while editing and with the dialog open', async ({
      page,
    }) => {
      await openPage(page)
      await page
        .getByRole('button', { name: 'Editar “Hospital Regional”' })
        .click()
      await expect(
        page
          .getByRole('form', { name: 'Editando “Hospital Regional”' })
          .getByRole('textbox', { name: 'Nome do local' })
      ).toBeFocused()
      await expectNoViolations(page)

      await page.getByRole('button', { name: 'Cancelar' }).click()
      await page
        .getByRole('button', { name: 'Remover “UPA 24h Varginha”' })
        .click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoViolations(page)
    })

    test('should add a place to the city shown and get ready for the next one', async ({
      page,
    }) => {
      const sent = await openPage(page)

      await nameField(page).fill('UBS Vila Nova')
      await addForm(page)
        .getByRole('combobox', { name: 'Tipo' })
        .selectOption({ label: 'UBS' })
      await addForm(page)
        .getByRole('textbox', { name: 'Bairro (opcional)' })
        .fill('Vila Nova')
      await page.keyboard.press('Enter')

      await expect(
        page.getByRole('status').filter({ hasText: 'adicionado' })
      ).toHaveText('“UBS Vila Nova” foi adicionado à lista.')
      await expect(page.getByText('UBS · Vila Nova')).toBeVisible()
      await expect(nameField(page)).toBeFocused()
      await expect(nameField(page)).toHaveValue('')
      await expect(
        addForm(page).getByRole('combobox', { name: 'Tipo' })
      ).toHaveValue('')
      expect(sent).toEqual([
        {
          name: 'UBS Vila Nova',
          type: 'ubs',
          neighborhood: 'Vila Nova',
          city: 'Varginha',
          state: 'MG',
        },
      ])
    })

    test('should edit in the row and give focus back to "Editar"', async ({
      page,
    }) => {
      const sent = await openPage(page)
      await page
        .getByRole('button', { name: 'Editar “Hospital Regional”' })
        .click()

      const form = page.getByRole('form', {
        name: 'Editando “Hospital Regional”',
      })
      await form
        .getByRole('combobox', { name: 'Tipo' })
        .selectOption({ label: 'Policlínica' })
      const name = form.getByRole('textbox', { name: 'Nome do local' })
      await name.fill('Policlínica Regional')
      await name.press('Enter')

      await expect(
        page.getByRole('button', { name: 'Editar “Policlínica Regional”' })
      ).toBeFocused()
      await expect(page.getByText('Policlínica · Centro')).toBeVisible()
      expect(sent).toEqual([
        {
          occurrencePlaceId: 'place_regional',
          name: 'Policlínica Regional',
          type: 'polyclinic',
          neighborhood: 'Centro',
        },
      ])
    })

    test('should remove a place and move focus to the list heading', async ({
      page,
    }) => {
      const sent = await openPage(page)
      await page
        .getByRole('button', { name: 'Remover “Hospital Regional”' })
        .click()

      await page.getByRole('button', { name: 'Remover local' }).click()

      await expect(
        page.getByRole('heading', { name: 'Locais de Varginha (MG)' })
      ).toBeFocused()
      await expect(
        page.getByText('“Hospital Regional” foi removido da lista.')
      ).toBeVisible()
      await expect(
        page.getByRole('link', { name: 'Removidos (2)' })
      ).toBeVisible()
      expect(sent).toEqual([{ occurrencePlaceId: 'place_regional' }])
    })
  })

  test.describe('Responsive Layout', () => {
    test('should put type and neighborhood side by side on desktop', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await openPage(page)

      const type = (await addForm(page)
        .getByRole('combobox', { name: 'Tipo' })
        .boundingBox())!
      const neighborhood = (await addForm(page)
        .getByRole('textbox', { name: 'Bairro (opcional)' })
        .boundingBox())!

      expect(neighborhood.y).toBe(type.y)
      expect(neighborhood.x).toBeGreaterThan(type.x + type.width)
    })

    test('should stack the fields and the row buttons on mobile, with 48px targets', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await openPage(page)

      const type = (await addForm(page)
        .getByRole('combobox', { name: 'Tipo' })
        .boundingBox())!
      const neighborhood = (await addForm(page)
        .getByRole('textbox', { name: 'Bairro (opcional)' })
        .boundingBox())!
      const name = (await page
        .getByText('Hospital Regional', { exact: true })
        .boundingBox())!
      const edit = (await page
        .getByRole('button', { name: 'Editar “Hospital Regional”' })
        .boundingBox())!

      expect(neighborhood.y).toBeGreaterThan(type.y + type.height)
      expect(type.height).toBeGreaterThanOrEqual(48)
      expect(edit.y).toBeGreaterThan(name.y + name.height)
      expect(edit.height).toBeGreaterThanOrEqual(48)
    })

    test('should keep a long name inside the screen on mobile', async ({
      page,
    }) => {
      await page.setViewportSize(MOBILE)
      await openPage(page)
      // One word longer than the phone's width: spaces alone would let any name wrap.
      const long =
        'Unidade de pneumoultramicroscopicossilicovulcanoconiótico da rede municipal'
      await nameField(page).fill(long)
      await addForm(page)
        .getByRole('combobox', { name: 'Tipo' })
        .selectOption({ label: 'Outro' })
      await page.getByRole('button', { name: 'Adicionar local' }).click()

      const name = page.getByText(long, { exact: true })
      await expect(name).toBeVisible()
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
