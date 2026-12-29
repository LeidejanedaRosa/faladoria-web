import type { Category } from '@features/complaint-categories/services/categoriesApi'

export const buildCategory = (overrides: Partial<Category> = {}): Category => ({
  id: 'cat_medicine',
  name: 'Falta de medicamento',
  addedAt: '2026-12-12T15:00:00.000Z',
  removedAt: null,
  ...overrides,
})

export const MEDICINE = buildCategory()
export const WAITING = buildCategory({
  id: 'cat_waiting',
  name: 'Demora no atendimento',
  addedAt: '2026-12-20T13:00:00.000Z',
})
export const OTHERS_REMOVED = buildCategory({
  id: 'cat_others',
  name: 'Outros',
  removedAt: '2026-12-22T18:00:00.000Z',
})
