import { accessKey, RequirePanelSession } from '@features/auth'

import { PanelLayout } from '../components/PanelLayout'

/**
 * Every panel page sits behind the session guard, inside the panel layout. The key starts the panel
 * over when the session becomes someone else's: no open form or answer stays on screen.
 */
export const PanelRoot = () => (
  <RequirePanelSession
    render={user => <PanelLayout key={accessKey(user)} user={user} />}
  />
)
