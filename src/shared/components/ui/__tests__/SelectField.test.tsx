import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SelectField } from '../SelectField'

describe('SelectField', () => {
  it('is a native select named by its label, with hint and error linked', () => {
    render(
      <SelectField
        label='Estado'
        hint='Onde fica a cidade'
        error='Escolha o estado.'
      >
        <option value=''>Escolha</option>
      </SelectField>
    )

    const select = screen.getByRole('combobox', { name: 'Estado' })
    expect(select.tagName).toBe('SELECT')
    expect(select).toHaveAccessibleDescription(
      'Onde fica a cidade Escolha o estado.'
    )
    expect(select).toHaveAttribute('aria-invalid', 'true')
  })

  it('is not marked invalid without an error', () => {
    render(
      <SelectField label='Estado'>
        <option value=''>Escolha</option>
      </SelectField>
    )

    expect(
      screen.getByRole('combobox', { name: 'Estado' })
    ).not.toHaveAttribute('aria-invalid')
  })

  it('reads a hint with a link in it, and is not described without one', () => {
    const { rerender } = render(
      <SelectField
        label='Local'
        hint={
          <>
            Nenhum local. <a href='/dashboard/locais'>Cadastrar</a>
          </>
        }
      >
        <option value=''>Escolha</option>
      </SelectField>
    )

    const select = screen.getByRole('combobox', { name: 'Local' })
    expect(select).toHaveAccessibleDescription('Nenhum local. Cadastrar')

    rerender(
      <SelectField label='Local' hint={undefined}>
        <option value=''>Escolha</option>
      </SelectField>
    )
    expect(select).not.toHaveAttribute('aria-describedby')
  })
})
