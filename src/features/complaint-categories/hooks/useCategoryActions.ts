import { useListActions } from '@shared/hooks/useListActions'

import { CATEGORIES_CONTENT } from '../data/categoriesContent'
import type { Category } from '../services/categoriesApi'
import { STALE_LIST_CODES } from '../utils/categoryErrorMessage'
import {
  useReactivateCategory,
  useRemoveCategory,
} from './useCategoryMutations'

const { removeDialog, row } = CATEGORIES_CONTENT

export const useCategoryActions = () =>
  useListActions<Category>({
    remove: useRemoveCategory(),
    reactivate: useReactivateCategory(),
    removedMessage: ({ name }) => removeDialog.removed(name),
    reactivatedMessage: ({ name }) => row.reactivated(name),
    staleCodes: STALE_LIST_CODES,
  })
