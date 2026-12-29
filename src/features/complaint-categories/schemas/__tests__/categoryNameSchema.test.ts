import { describe, expect, it } from 'vitest'

import { categoryNameSchema } from '../categoryNameSchema'

const messageOf = (name: string) =>
  categoryNameSchema.safeParse({ name }).error?.issues[0]?.message

describe('categoryNameSchema', () => {
  it('sends the name without the spaces around it, as the API keeps it', () => {
    expect(categoryNameSchema.parse({ name: '  Falta de vacina ' })).toEqual({
      name: 'Falta de vacina',
    })
  })

  it('asks for a name when there are only spaces', () => {
    expect(messageOf('   ')).toBe('Escreva o nome da classificação.')
  })

  it('accepts 100 characters and refuses 101, the API limit', () => {
    expect(messageOf('a'.repeat(100))).toBeUndefined()
    expect(messageOf('a'.repeat(101))).toBe('Use até 100 caracteres.')
  })
})
