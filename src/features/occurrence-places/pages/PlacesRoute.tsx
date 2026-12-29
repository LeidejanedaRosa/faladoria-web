import { RequireRole } from '@features/panel'

import { PlacesPage } from './PlacesPage'

/** Every role reads the places; only the administration changes them. */
export const PlacesRoute = () => (
  <RequireRole roles={['admin']}>
    <PlacesPage />
  </RequireRole>
)
