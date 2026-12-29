import { useQuery } from '@tanstack/react-query'

import {
  fetchServiceAreas,
  type ServiceAreaStatus,
} from '../services/serviceAreasApi'

export const SERVICE_AREAS_QUERY_KEY = ['service-areas'] as const

/** `enabled: false` for a caller who may not read the list (only the admin may). */
export const useServiceAreas = (status: ServiceAreaStatus, enabled = true) =>
  useQuery({
    queryKey: [...SERVICE_AREAS_QUERY_KEY, status],
    queryFn: ({ signal }) => fetchServiceAreas(status, signal),
    enabled,
  })
