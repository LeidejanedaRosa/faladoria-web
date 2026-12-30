import { fakeCategoriesApi } from '@/test/fakeCategoriesApi'
import { MEDICINE, OTHERS_REMOVED, WAITING } from '@/test/fixtures/categories'
import { holdResponses } from '@/test/holdResponses'
import { stubApi } from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { CategoriesPage } from '../CategoriesPage'

type FakeOptions = Parameters<typeof fakeCategoriesApi>[1]

const PATH = '/dashboard/classificacoes'

const renderPage = (options: FakeOptions = {}, url = PATH) => {
  const state = fakeCategoriesApi(stubApi(), {
    active: [WAITING, MEDICINE],
    removed: [OTHERS_REMOVED],
    ...options,
  })
  render(
    <MemoryRouter initialEntries={[url]}>
      <CategoriesPage />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() }
  )
  return state
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const nameField = () =>
  screen.getByRole('textbox', { name: 'Nome da classificação' })
const announcement = () =>
  screen
    .getAllByRole('status')
    .find(element => element.tagName === 'P' && element.textContent)
const listHeading = () =>
  screen.getByRole('heading', { name: 'Lista de classificações' })
const add = async (name: string) => {
  await userEvent.type(nameField(), name)
  await userEvent.click(
    screen.getByRole('button', { name: 'Adicionar classificação' })
  )
}

describe('CategoriesPage', () => {
  describe('the lists', () => {
    it('shows the classifications in force, each with the day it was created', async () => {
      renderPage()

      expect(
        await screen.findByText('Falta de medicamento')
      ).toBeInTheDocument()
      expect(screen.getByText('Criada em 20/12/2026')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Ativas (2)' })).toHaveAttribute(
        'aria-current',
        'true'
      )
      expect(
        await screen.findByRole('link', { name: 'Removidas (1)' })
      ).toHaveAttribute('href', `${PATH}?situacao=removidas`)
    })

    it('shows the removed ones from their own address, with the way back', async () => {
      renderPage({}, `${PATH}?situacao=removidas`)

      expect(await screen.findByText('Outros')).toBeInTheDocument()
      expect(screen.getByText('Removida em 22/12/2026')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Reativar “Outros”' })
      ).toBeInTheDocument()
      expect(screen.queryByText('Falta de medicamento')).not.toBeInTheDocument()
    })

    it('says that no complaint can be published while the list is empty', async () => {
      renderPage({ active: [] })

      expect(
        await screen.findByText(
          /Sem ela, nenhuma reclamação pode ser publicada/
        )
      ).toBeInTheDocument()
    })
  })

  describe('adding', () => {
    it('adds the name without the spaces around it and gets ready for the next one', async () => {
      const state = renderPage()
      await screen.findByText('Falta de medicamento')

      await add('  Falta de vacina ')

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“Falta de vacina” foi adicionada à lista.'
        )
      )
      expect(state.active.map(item => item.name)).toContain('Falta de vacina')
      expect(await screen.findByText('Falta de vacina')).toBeInTheDocument()
      expect(nameField()).toHaveValue('')
      expect(nameField()).toHaveFocus()
    })

    it('asks for a name before sending anything', async () => {
      const state = renderPage()
      await screen.findByText('Falta de medicamento')

      await userEvent.click(
        screen.getByRole('button', { name: 'Adicionar classificação' })
      )

      expect(
        await screen.findByText('Escreva o nome da classificação.')
      ).toBeInTheDocument()
      expect(nameField()).toHaveFocus()
      expect(state.active).toHaveLength(2)
    })

    it('shows a repeated name on the field itself, not as a page alert', async () => {
      renderPage({
        failChangesWith: {
          status: 409,
          code: 'COMPLAINT_CATEGORY_ALREADY_EXISTS',
        },
      })
      await screen.findByText('Falta de medicamento')

      await add('falta de medicamento')

      expect(
        await screen.findByText(/Já existe uma classificação com este nome/)
      ).toBeInTheDocument()
      expect(nameField()).toHaveAttribute('aria-invalid', 'true')
      expect(nameField()).toHaveFocus()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('renaming', () => {
    it('renames in the row itself, warns it changes every case, and gives focus back', async () => {
      const state = renderPage()
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Renomear “Falta de medicamento”',
        })
      )

      const form = screen.getByRole('form', {
        name: 'Renomeando “Falta de medicamento”',
      })
      const field = within(form).getByRole('textbox', { name: 'Novo nome' })
      expect(field).toHaveFocus()
      expect(field).toHaveAccessibleDescription(
        /aparece em todos os casos com esta classificação, também no quadro público/
      )
      await userEvent.clear(field)
      await userEvent.type(field, 'Falta de remédio')
      await userEvent.click(
        within(form).getByRole('button', { name: 'Salvar' })
      )

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“Falta de medicamento” agora se chama “Falta de remédio”.'
        )
      )
      expect(state.active.map(item => item.name)).toContain('Falta de remédio')
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Renomear “Falta de remédio”' })
        ).toHaveFocus()
      )
    })

    it('cancels without saving and gives focus back to "Renomear"', async () => {
      const state = renderPage()
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Renomear “Falta de medicamento”',
        })
      )

      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

      expect(
        screen.getByRole('button', { name: 'Renomear “Falta de medicamento”' })
      ).toHaveFocus()
      expect(state.active.map(item => item.name)).toContain(
        'Falta de medicamento'
      )
    })
  })

  describe('removing', () => {
    it('says the old cases keep the name, removes, and moves focus to the list heading', async () => {
      const state = renderPage()
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Remover “Falta de medicamento”',
        })
      )
      const dialog = screen.getByRole('dialog', {
        name: 'Remover “Falta de medicamento”?',
      })
      expect(
        within(dialog).getByText(/Os casos já publicados com ela continuam/)
      ).toBeInTheDocument()

      await userEvent.click(
        within(dialog).getByRole('button', { name: 'Remover classificação' })
      )

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“Falta de medicamento” foi removida da lista.'
        )
      )
      expect(listHeading()).toHaveFocus()
      expect(state.removed.map(item => item.name)).toContain(
        'Falta de medicamento'
      )
      expect(
        await screen.findByRole('link', { name: 'Removidas (2)' })
      ).toBeInTheDocument()
    })

    it('keeps the dialog open with the reason when the removal fails', async () => {
      renderPage({
        failChangesWith: {
          status: 409,
          code: 'COMPLAINT_CATEGORY_CONCURRENT_CHANGE',
        },
      })
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Remover “Falta de medicamento”',
        })
      )

      await userEvent.click(
        screen.getByRole('button', { name: 'Remover classificação' })
      )

      const dialog = screen.getByRole('dialog')
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        'Outra pessoa alterou esta classificação agora mesmo.'
      )
      expect(dialog).toHaveAttribute('open')
    })
  })

  it('reactivates a removed one, says so and moves focus to the list heading', async () => {
    const state = renderPage({}, `${PATH}?situacao=removidas`)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Reativar “Outros”' })
    )

    await waitFor(() =>
      expect(announcement()).toHaveTextContent(
        '“Outros” voltou para a lista de classificações.'
      )
    )
    expect(listHeading()).toHaveFocus()
    expect(state.active.map(item => item.name)).toContain('Outros')
  })

  describe('while the API is slow', () => {
    it('keeps a new name typed while the classification was being added', async () => {
      const { hold, release } = holdResponses()
      renderPage({ holdChanges: hold })
      await screen.findByText('Falta de medicamento')

      await add('Falta de vacina')
      await userEvent.clear(nameField())
      await userEvent.type(nameField(), 'Falta de leito')
      release()

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“Falta de vacina” foi adicionada à lista.'
        )
      )
      expect(nameField()).toHaveValue('Falta de leito')
    })

    it('keeps the rename open with what was changed while saving', async () => {
      const { hold, release } = holdResponses()
      renderPage({ holdChanges: hold })
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Renomear “Falta de medicamento”',
        })
      )
      const field = screen.getByRole('textbox', { name: 'Novo nome' })
      await userEvent.clear(field)
      await userEvent.type(field, 'Falta de remédio')
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

      await userEvent.type(field, 's')
      release()

      await waitFor(() =>
        expect(announcement()).toHaveTextContent(
          '“Falta de medicamento” agora se chama “Falta de remédio”.'
        )
      )
      expect(screen.getByRole('textbox', { name: 'Novo nome' })).toHaveValue(
        'Falta de remédios'
      )
    })
  })
})
