import { type FormEvent, useRef, useState } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import { isSameDraft } from '@shared/utils/isSameDraft'
import { useForm } from 'react-hook-form'

import { STATUS_CHANGE_CONTENT as content } from '../data/statusChangeContent'
import type { StatusTarget } from '../data/statusGroups'
import {
  statusChangeSchema,
  type StatusChangeValues,
} from '../schemas/statusChangeSchema'
import { identityLeakMessage } from '../utils/statusChangeErrorMessage'
import type { StatusChangeMutation } from './useStatusChange'

interface StatusChangeFormOptions {
  /** What the case can move to now. */
  options: readonly StatusTarget[]
  mutation: StatusChangeMutation
}

/** The choice, the texts, and the confirmation that "Resolvida" asks for. */
export const useStatusChangeForm = ({
  options,
  mutation,
}: StatusChangeFormOptions) => {
  const form = useForm<StatusChangeValues>({
    resolver: zodResolver(statusChangeSchema),
    defaultValues: { publicMessage: '', internalNote: '' },
  })
  const [asking, setAsking] = useState<StatusChangeValues>()
  const messageRef = useRef<HTMLTextAreaElement | null>(null)
  // Where the question sends the focus when it closes: back to the button by default, to the
  // message when the API refused it, or the focus put there would be taken away again.
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const send = (values: StatusChangeValues) => {
    // The fields stay editable while it saves: an answer only touches the draft it was about.
    const sent = form.getValues()
    const isUnchanged = () => isSameDraft(sent, form.getValues())
    mutation.mutate(
      { ...values, internalNote: values.internalNote || undefined },
      {
        onSuccess: () => {
          setAsking(undefined)
          if (isUnchanged()) form.reset()
          else form.resetField('target')
        },
        onError: error => {
          const leak = identityLeakMessage(error)
          if (!leak) return
          setAsking(undefined)
          // Only the message decides: it is what the API refused. Rewritten since, the refusal
          // is still said, for the whole form, without marking a text the API never saw.
          if (form.getValues('publicMessage') !== sent.publicMessage) {
            form.setError('root', { message: leak })
            return
          }
          returnFocusRef.current = messageRef.current
          form.setError(
            'publicMessage',
            { message: leak },
            { shouldFocus: true }
          )
        },
      }
    )
  }

  const submit = (event: FormEvent) =>
    void form.handleSubmit(values => {
      // A radio that disappears fires no change: the form would still hold a status the case
      // can no longer go to, and that the screen no longer shows.
      if (!options.includes(values.target)) {
        form.setError(
          'target',
          { message: content.errors.targetGone },
          { shouldFocus: true }
        )
        return
      }
      mutation.reset()
      returnFocusRef.current = null
      if (values.target === 'resolved') setAsking(values)
      else send(values)
    })(event)

  return {
    form,
    submit,
    messageRef,
    returnFocusRef,
    isAsking: asking !== undefined,
    confirm: () => asking && send(asking),
    cancel: () => setAsking(undefined),
  }
}
