import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ComplaintDetail } from '../services/complaintsApi'
import { useSendInvite } from './useSendInvite'

const { conversation: content } = COMPLAINTS_CONTENT

/** The "Enviar convite" button: sends it and tells how it went. */
export const useInviteFlow = (
  complaint: ComplaintDetail,
  say: (text: string, isScreenReaderOnly?: boolean) => void
) => {
  const invite = useSendInvite(complaint)

  const onInvite = () => {
    say('')
    invite.mutate(undefined, {
      // The reload brings the "Convite enviado" notice: only the 202 has more to say on screen.
      onSuccess: result =>
        result ? say(content.invitedPending) : say(content.invited, true),
    })
  }

  return { invite, onInvite }
}
