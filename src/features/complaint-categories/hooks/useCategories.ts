import type { ListStatus } from '@shared/utils/listStatus'
import { useQuery } from '@tanstack/react-query'

import { fetchCategories } from '../services/categoriesApi'

export const CATEGORIES_QUERY_KEY = ['complaint-categories'] as const

export const useCategories = (status: ListStatus) =>
  useQuery({
    queryKey: [...CATEGORIES_QUERY_KEY, status],
    queryFn: ({ signal }) => fetchCategories(status, signal),
  })
