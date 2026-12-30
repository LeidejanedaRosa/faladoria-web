import { useEffect, useId, useRef, useState } from 'react'

import { Button, FieldMessages, FormAlert } from '@shared/components/ui'
import { cn } from '@shared/utils/cn'
import { isFocusLost } from '@shared/utils/isFocusLost'

import { IDENTITY_CONTENT as content } from '../data/notesContent'
import { useIdentitySharing } from '../hooks/useCaseNotes'
import type { ComplaintDetail } from '../services/complaintsApi'
import { identityErrorMessage } from '../utils/notesErrorMessage'

type Sharing = ReturnType<typeof useIdentitySharing>

/** The consent is the confirmation: the API takes the name only with it, and so does the button. */
const ShareControls = ({
  share,
  onAct,
}: {
  share: Sharing['share']
  onAct: () => void
}) => {
  const [hasConsent, setHasConsent] = useState(false)
  const [error, setError] = useState('')
  const consentId = useId()
  const errorId = `${consentId}-error`
  const consentRef = useRef<HTMLInputElement>(null)

  const submit = () => {
    if (!hasConsent) {
      setError(content.consentRequired)
      consentRef.current?.focus()
      return
    }
    onAct()
    share.mutate()
  }

  return (
    <div className='flex flex-col items-start gap-3'>
      <label
        htmlFor={consentId}
        className={cn(
          'flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3',
          error ? 'border-red-600' : 'border-slate-300'
        )}
      >
        <input
          ref={consentRef}
          id={consentId}
          type='checkbox'
          checked={hasConsent}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={event => {
            setHasConsent(event.target.checked)
            setError('')
          }}
          className='accent-purple-dark mt-0.5 h-5 w-5 shrink-0'
        />
        <span className='text-base text-slate-900'>{content.consent}</span>
      </label>
      <FieldMessages errorId={errorId} error={error} />
      <Button
        variant='secondary'
        isLoading={share.isPending}
        loadingText={content.sharing}
        onClick={submit}
      >
        {content.share}
      </Button>
    </div>
  )
}

const RevokeControls = ({
  revoke,
  onAct,
}: {
  revoke: Sharing['revoke']
  onAct: () => void
}) => (
  <div className='flex flex-col items-start gap-2'>
    <Button
      variant='secondary'
      isLoading={revoke.isPending}
      loadingText={content.revoking}
      onClick={() => {
        onAct()
        revoke.mutate()
      }}
    >
      {content.revoke}
    </Button>
    <p className='text-sm text-slate-600'>{content.revokeHint}</p>
  </div>
)

/** Only for a person who asked for secrecy: let the manager see her name, once she agreed. */
export const IdentitySharing = ({
  complaint,
}: {
  complaint: ComplaintDetail
}) => {
  const { share, revoke } = useIdentitySharing(complaint.id)
  const isShared = Boolean(complaint.identitySharedWithManager)
  const stateRef = useRef<HTMLParagraphElement>(null)
  // The state when someone pressed a button: once it changes, that button gave way to the other
  // one, and the focus goes to the sentence that says how it is now. Once only, and only if the
  // focus went with the button: after a failure, the person may have moved on.
  const sharedWhenActed = useRef<boolean | undefined>(undefined)

  useEffect(() => {
    const acted = sharedWhenActed.current
    if (acted === undefined || acted === isShared) return
    sharedWhenActed.current = undefined
    if (isFocusLost(null)) stateRef.current?.focus()
  }, [isShared])

  const act = (other: Sharing['share']) => () => {
    sharedWhenActed.current = isShared
    other.reset()
  }

  return (
    <section aria-labelledby='identity-heading' className='flex flex-col gap-3'>
      <h3
        id='identity-heading'
        className='text-lg font-semibold text-slate-900'
      >
        {content.heading}
      </h3>
      <p
        ref={stateRef}
        tabIndex={-1}
        className='text-base text-slate-800 focus:outline-none'
      >
        {isShared ? content.shared : content.kept}
      </p>
      <p className='text-sm text-slate-600'>{content.onlyName}</p>
      <FormAlert message={identityErrorMessage(share.error ?? revoke.error)} />
      {isShared ? (
        <RevokeControls revoke={revoke} onAct={act(share)} />
      ) : (
        <ShareControls share={share} onAct={act(revoke)} />
      )}
    </section>
  )
}
