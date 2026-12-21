import { useQuery } from '@tanstack/react-query'

import { fetchComplaint } from '../services/complaintsApi'

export const useComplaint = (id: string) =>
  useQuery({
    queryKey: ['complaints', 'detail', id],
    queryFn: ({ signal }) => fetchComplaint(id, signal),
  })
