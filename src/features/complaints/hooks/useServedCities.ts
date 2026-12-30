import { useQuery } from '@tanstack/react-query'

import { fetchServedCities } from '../services/complaintsApi'

/** The public list, not the admin's: the assistant moderates too, and may read only this one. */
export const useServedCities = () =>
  useQuery({
    queryKey: ['served-cities'],
    queryFn: ({ signal }) => fetchServedCities(signal),
  })
