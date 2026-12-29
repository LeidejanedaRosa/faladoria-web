import { describe, expect, it } from 'vitest'

import { placeDetailsSchema } from '../placeDetailsSchema'

const VALID = { name: 'UBS Vila Nova', type: 'ubs', neighborhood: 'Centro' }

const messageOf = (overrides: Partial<typeof VALID>) =>
  placeDetailsSchema.safeParse({ ...VALID, ...overrides }).error?.issues[0]
    ?.message

describe('placeDetailsSchema', () => {
  it('sends name and neighborhood without the spaces around them, as the API keeps them', () => {
    expect(
      placeDetailsSchema.parse({
        name: '  UBS Vila Nova ',
        type: 'ubs',
        neighborhood: ' Centro ',
      })
    ).toEqual(VALID)
  })

  it('asks for a name when there are only spaces', () => {
    expect(messageOf({ name: '   ' })).toBe('Escreva o nome do local.')
  })

  it('accepts a 200-character name and refuses 201, the API limit', () => {
    expect(messageOf({ name: 'a'.repeat(200) })).toBeUndefined()
    expect(messageOf({ name: 'a'.repeat(201) })).toBe('Use até 200 caracteres.')
  })

  it('asks for a type while none is chosen, and refuses one the API does not know', () => {
    expect(messageOf({ type: '' })).toBe('Escolha o tipo do local.')
    expect(messageOf({ type: 'clinic' })).toBe('Escolha o tipo do local.')
  })

  it('takes an empty neighborhood, which the API stores as not said', () => {
    expect(messageOf({ neighborhood: '' })).toBeUndefined()
  })

  it('accepts a 100-character neighborhood and refuses 101', () => {
    expect(messageOf({ neighborhood: 'a'.repeat(100) })).toBeUndefined()
    expect(messageOf({ neighborhood: 'a'.repeat(101) })).toBe(
      'Use até 100 caracteres.'
    )
  })
})
