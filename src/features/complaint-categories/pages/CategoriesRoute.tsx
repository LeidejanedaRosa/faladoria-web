import { RequireRole } from '@features/panel'

import { CategoriesPage } from './CategoriesPage'

/** Every role reads the classifications; only the administration changes them. */
export const CategoriesRoute = () => (
  <RequireRole roles={['admin']}>
    <CategoriesPage />
  </RequireRole>
)
