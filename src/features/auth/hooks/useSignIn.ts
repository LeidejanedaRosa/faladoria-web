import { useMutation, useQueryClient } from '@tanstack/react-query'

import { signIn } from '../services/authApi'
import { renewSession } from '../utils/renewSession'

export const useSignIn = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: signIn,
    onSuccess: () => renewSession(queryClient),
  })
}
