import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TextAreaField } from '../TextAreaField'

describe('TextAreaField', () => {
  it('ties the visible label to a multi-line field', () => {
    render(<TextAreaField label='Relato' />)

    expect(screen.getByLabelText('Relato').tagName).toBe('TEXTAREA')
  })

  it('marks the field invalid and reads hint and error together', () => {
    render(
      <TextAreaField
        label='Relato'
        hint='Até 2.000 caracteres.'
        error='Escreva o relato.'
      />
    )

    const field = screen.getByLabelText('Relato')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription(
      'Até 2.000 caracteres. Escreva o relato.'
    )
  })

  it('is neither invalid nor described when there is no hint or error', () => {
    render(<TextAreaField label='Relato' />)

    const field = screen.getByLabelText('Relato')
    expect(field).not.toHaveAttribute('aria-invalid')
    expect(field).not.toHaveAttribute('aria-describedby')
  })
})
