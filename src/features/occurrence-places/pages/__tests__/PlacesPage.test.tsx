import { fakeOccurrencePlacesApi } from '@/test/fakeOccurrencePlacesApi'
import {
  ALFENAS_SANTA_CASA,
  OLD_PHARMACY_REMOVED,
  REGIONAL,
  UBS_VILA_PINTO,
} from '@/test/fixtures/occurrencePlaces'
import { ALFENAS, VARGINHA } from '@/test/fixtures/serviceAreas'
import { stubApi } from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PlacesPage } from '../PlacesPage'

type FakeOptions = Parameters<typeof fakeOccurrencePlacesApi>[1]

const PATH = '/dashboard/locais'
const VARGINHA_URL = `${PATH}?estado=MG&cidade=Varginha`

const CurrentSearch = () => <p data-testid='search'>{useLocation().search}</p>

const renderPage = (options: FakeOptions = {}, url = VARGINHA_URL) => {
  const state = fakeOccurrencePlacesApi(stubApi(), {
    cities: [VARGINHA, ALFENAS],
    places: [
      REGIONAL,
      UBS_VILA_PINTO,
      OLD_PHARMACY_REMOVED,
      ALFENAS_SANTA_CASA,
    ],
    ...options,
  })
  render(
    <MemoryRouter initialEntries={[url]}>
      <PlacesPage />
      <CurrentSearch />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() }
  )
  return state
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const cityField = () => screen.getByRole('combobox', { name: 'Cidade' })
const addForm = () =>
  screen.getByRole('button', { name: 'Adicionar local' }).closest('form')!
const announcement = () =>
  screen
    .getAllByRole('status')
    .find(element => element.tagName === 'P' && element.textContent)
const listHeading = () =>
  screen.getByRole('heading', { name: 'Locais de Varginha (MG)' })
const fillNewPlace = async (name: string, type: string) => {
  const form = within(addForm())
  await userEvent.type(
    form.getByRole('textbox', { name: 'Nome do local' }),
    name
  )
  await userEvent.selectOptions(
    form.getByRole('combobox', { name: 'Tipo' }),
    type
  )
}

describe('PlacesPage', () => {
  describe('the city', () => {
    it('shows the places of the city in the address, each with its type, neighborhood and day', async () => {
      renderPage()

      expect(await screen.findByText('Hospital Regional')).toBeInTheDocument()
      expect(screen.getByText('Hospital · Centro')).toBeInTheDocument()
      // Without a neighborhood, only the type: no dangling separator.
      const vilaPinto = screen.getByText('UBS Vila Pinto').closest('li')!
      expect(within(vilaPinto).getByText('UBS')).toBeInTheDocument()
      expect(screen.getByText('Criado em 20/12/2026')).toBeInTheDocument()
      expect(
        screen.queryByText('Santa Casa de Alfenas')
      ).not.toBeInTheDocument()
      expect(cityField()).toHaveValue('MG/Varginha')
      expect(screen.getByRole('link', { name: 'Ativos (2)' })).toHaveAttribute(
        'aria-current',
        'true'
      )
    })

    it('keeps the city on the way to the removed list', async () => {
      renderPage()

      expect(
        await screen.findByRole('link', { name: 'Removidos (1)' })
      ).toHaveAttribute(
        'href',
        `${PATH}?estado=MG&cidade=Varginha&situacao=removidas`
      )
    })

    it('opens the first served city by name when the address has none', async () => {
      renderPage({}, PATH)

      expect(
        await screen.findByText('Santa Casa de Alfenas')
      ).toBeInTheDocument()
      expect(cityField()).toHaveValue('MG/Alfenas')
    })

    it('opens the first served city when the one in the address is not served', async () => {
      renderPage({}, `${PATH}?estado=MG&cidade=Lavras`)

      expect(
        await screen.findByText('Santa Casa de Alfenas')
      ).toBeInTheDocument()
    })

    it('switches the list and the address to the city chosen', async () => {
      renderPage()
      await screen.findByText('Hospital Regional')

      await userEvent.selectOptions(cityField(), 'Alfenas (MG)')

      expect(
        await screen.findByText('Santa Casa de Alfenas')
      ).toBeInTheDocument()
      expect(screen.queryByText('Hospital Regional')).not.toBeInTheDocument()
      expect(screen.getByTestId('search')).toHaveTextContent(
        '?estado=MG&cidade=Alfenas'
      )
    })

    it('sends what is typed after switching to the city chosen, not the first one', async () => {
      const state = renderPage()
      await screen.findByText('Hospital Regional')
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Nome do local' }),
        'Rascunho'
      )

      await userEvent.selectOptions(cityField(), 'Alfenas (MG)')

      expect(
        screen.getByRole('textbox', { name: 'Nome do local' })
      ).toHaveValue('')
      await fillNewPlace('UPA Alfenas', 'UPA')
      await userEvent.click(
        screen.getByRole('button', { name: 'Adicionar local' })
      )
      await waitFor(() => expect(state.sent).toHaveLength(1))
      expect(state.sent[0]).toMatchObject({ city: 'Alfenas', state: 'MG' })
    })

    it('points to the served cities page when there is none yet', async () => {
      renderPage({ cities: [] })

      expect(
        await screen.findByRole('link', { name: 'Cidades atendidas' })
      ).toHaveAttribute('href', '/dashboard/cidades')
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    })

    it('says that no complaint from the city can be published while it has no place', async () => {
      renderPage({ places: [] })

      expect(
        await screen.findByText(
          /Sem ele, nenhuma reclamação daqui pode ser publicada/
        )
      ).toBeInTheDocument()
    })
  })

  describe('adding', () => {
    it('adds to the city shown, without the spaces around, and gets ready for the next one', async () => {
      const state = renderPage()
      await screen.findByText('Hospital Regional')

      await fillNewPlace('  UBS Nova ', 'UBS')
      await userEvent.click(
        screen.getByRole('button', { name: 'Adicionar local' })
      )

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“UBS Nova” foi adicionado à lista.'
        )
      )
      expect(state.sent).toEqual([
        {
          name: 'UBS Nova',
          type: 'ubs',
          neighborhood: '',
          city: 'Varginha',
          state: 'MG',
        },
      ])
      expect(await screen.findByText('UBS Nova')).toBeInTheDocument()
      const name = screen.getByRole('textbox', { name: 'Nome do local' })
      expect(name).toHaveValue('')
      expect(name).toHaveFocus()
      expect(screen.getByRole('combobox', { name: 'Tipo' })).toHaveValue('')
    })

    it('asks for the name and the type before sending anything', async () => {
      const state = renderPage()
      await screen.findByText('Hospital Regional')

      await userEvent.click(
        screen.getByRole('button', { name: 'Adicionar local' })
      )

      expect(
        await screen.findByText('Escreva o nome do local.')
      ).toBeInTheDocument()
      expect(screen.getByText('Escolha o tipo do local.')).toBeInTheDocument()
      expect(
        screen.getByRole('textbox', { name: 'Nome do local' })
      ).toHaveFocus()
      expect(state.sent).toEqual([])
    })

    it('shows a name repeated in the city on the field itself, not as a page alert', async () => {
      renderPage({
        failChangesWith: {
          status: 409,
          code: 'OCCURRENCE_PLACE_ALREADY_EXISTS',
        },
      })
      await screen.findByText('Hospital Regional')

      await fillNewPlace('Hospital Regional', 'Hospital')
      await userEvent.click(
        screen.getByRole('button', { name: 'Adicionar local' })
      )

      const name = screen.getByRole('textbox', { name: 'Nome do local' })
      expect(
        await screen.findByText(
          'Já existe um local com este nome nesta cidade.'
        )
      ).toBeInTheDocument()
      expect(name).toHaveAttribute('aria-invalid', 'true')
      expect(name).toHaveFocus()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('editing', () => {
    it('fixes name, type and neighborhood in the row, warns about the name, and gives focus back', async () => {
      const state = renderPage()
      await userEvent.click(
        await screen.findByRole('button', { name: 'Editar “UBS Vila Pinto”' })
      )

      const form = within(
        screen.getByRole('form', { name: 'Editando “UBS Vila Pinto”' })
      )
      const name = form.getByRole('textbox', { name: 'Nome do local' })
      expect(name).toHaveFocus()
      expect(name).toHaveAccessibleDescription(
        /aparece em todos os casos deste local, também no quadro público/
      )
      expect(form.getByText(/A cidade não muda/)).toBeInTheDocument()
      expect(form.getByRole('combobox', { name: 'Tipo' })).toHaveValue('ubs')
      await userEvent.clear(name)
      await userEvent.type(name, 'UBS Vila Pinto II')
      await userEvent.type(
        form.getByRole('textbox', { name: 'Bairro (opcional)' }),
        'Vila Pinto'
      )
      await userEvent.click(form.getByRole('button', { name: 'Salvar' }))

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“UBS Vila Pinto II” foi atualizado.'
        )
      )
      expect(state.sent).toEqual([
        {
          occurrencePlaceId: 'place_vila_pinto',
          name: 'UBS Vila Pinto II',
          type: 'ubs',
          neighborhood: 'Vila Pinto',
        },
      ])
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Editar “UBS Vila Pinto II”' })
        ).toHaveFocus()
      )
      expect(screen.getByText('UBS · Vila Pinto')).toBeInTheDocument()
    })

    it('cancels without saving and gives focus back to "Editar"', async () => {
      const state = renderPage()
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Editar “Hospital Regional”',
        })
      )

      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

      expect(
        screen.getByRole('button', { name: 'Editar “Hospital Regional”' })
      ).toHaveFocus()
      expect(state.sent).toEqual([])
    })
  })

  describe('removing', () => {
    it('says the old cases keep the name, removes, and moves focus to the list heading', async () => {
      const state = renderPage()
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Remover “Hospital Regional”',
        })
      )
      const dialog = within(
        screen.getByRole('dialog', { name: 'Remover “Hospital Regional”?' })
      )
      expect(
        dialog.getByText(/Os casos já publicados com ele continuam/)
      ).toBeInTheDocument()

      await userEvent.click(
        dialog.getByRole('button', { name: 'Remover local' })
      )

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“Hospital Regional” foi removido da lista.'
        )
      )
      expect(listHeading()).toHaveFocus()
      expect(state.sent).toEqual([{ occurrencePlaceId: 'place_regional' }])
      expect(
        await screen.findByRole('link', { name: 'Removidos (2)' })
      ).toBeInTheDocument()
    })

    it('keeps the dialog open with the reason when the removal fails', async () => {
      renderPage({
        failChangesWith: {
          status: 409,
          code: 'OCCURRENCE_PLACE_CONCURRENT_CHANGE',
        },
      })
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Remover “Hospital Regional”',
        })
      )

      await userEvent.click(
        screen.getByRole('button', { name: 'Remover local' })
      )

      const dialog = screen.getByRole('dialog')
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        'Outra pessoa alterou este local agora mesmo.'
      )
      expect(dialog).toHaveAttribute('open')
    })
  })

  it('reactivates a removed one, says so and moves focus to the list heading', async () => {
    const state = renderPage({}, `${VARGINHA_URL}&situacao=removidas`)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Reativar “Farmácia Antiga”' })
    )

    await waitFor(() =>
      expect(announcement()).toHaveTextContent(
        '“Farmácia Antiga” voltou para a lista de locais.'
      )
    )
    expect(listHeading()).toHaveFocus()
    expect(state.sent).toEqual([{ occurrencePlaceId: 'place_pharmacy' }])
  })

  it('offers a retry when the served cities do not load', async () => {
    stubApi().mockRejectedValue(new TypeError('offline'))
    render(
      <MemoryRouter initialEntries={[PATH]}>
        <PlacesPage />
      </MemoryRouter>,
      { wrapper: createQueryWrapper() }
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as cidades agora.'
    )
    expect(
      screen.getByRole('button', { name: 'Tentar de novo' })
    ).toBeInTheDocument()
  })
})
