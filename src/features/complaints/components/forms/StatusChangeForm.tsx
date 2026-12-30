import {
  Button,
  ConfirmDialog,
  FormAlert,
  TextAreaField,
} from '@shared/components/ui'
import { mergeRefs } from '@shared/utils/mergeRefs'

import { STATUS_CHANGE_CONTENT as content } from '../../data/statusChangeContent'
import type { StatusTarget } from '../../data/statusGroups'
import type { StatusChangeMutation } from '../../hooks/useStatusChange'
import { useStatusChangeForm } from '../../hooks/useStatusChangeForm'
import { statusChangeErrorMessage } from '../../utils/statusChangeErrorMessage'
import { StatusTargetField } from './StatusTargetField'

interface StatusChangeFormProps {
  options: readonly StatusTarget[]
  mutation: StatusChangeMutation
  /** The manager on a case in secrecy: the board gets a standard text, not theirs. */
  isSecret: boolean
}

/** The message's label says where it goes before a word is typed. */
const messageField = (isSecret: boolean, target: StatusTarget | undefined) => {
  if (!isSecret) {
    return { label: content.publicMessage, hint: content.publicMessageHint }
  }
  return {
    label: content.teamMessage,
    hint: target
      ? content.teamMessageHint(content.standardTexts[target])
      : content.teamMessageNoTarget,
  }
}

export const StatusChangeForm = ({
  options,
  mutation,
  isSecret,
}: StatusChangeFormProps) => {
  const {
    form,
    submit,
    messageRef,
    returnFocusRef,
    isAsking,
    confirm,
    cancel,
  } = useStatusChangeForm({
    options,
    mutation,
  })
  const {
    register,
    watch,
    formState: { errors },
  } = form
  const error = statusChangeErrorMessage(mutation.error)
  const { ref: messageFieldRef, ...message } = register('publicMessage')

  return (
    <form noValidate onSubmit={submit} className='flex flex-col gap-5'>
      <StatusTargetField
        options={options}
        registration={register('target')}
        error={errors.target?.message}
      />
      {isSecret && (
        <p className='rounded-lg border border-amber-200 bg-amber-50 p-3 text-base text-amber-900 lg:text-sm'>
          {content.secrecy}
        </p>
      )}
      <TextAreaField
        {...messageField(isSecret, watch('target'))}
        error={errors.publicMessage?.message}
        aria-required
        rows={3}
        ref={mergeRefs(messageFieldRef, messageRef)}
        {...message}
      />
      <TextAreaField
        label={content.internalNote}
        hint={content.internalNoteHint}
        error={errors.internalNote?.message}
        rows={3}
        {...register('internalNote')}
      />
      <FormAlert
        message={isAsking ? undefined : (error ?? errors.root?.message)}
      />
      <Button
        type='submit'
        isLoading={mutation.isPending && !isAsking}
        loadingText={content.submitting}
        className='self-start'
      >
        {content.submit}
      </Button>
      <ConfirmDialog
        isOpen={isAsking}
        title={content.confirmTitle}
        confirmLabel={content.confirm}
        confirmingLabel={content.confirming}
        cancelLabel={content.cancel}
        isConfirming={mutation.isPending}
        error={error}
        onConfirm={confirm}
        onCancel={cancel}
        returnFocusRef={returnFocusRef}
      >
        <p>{isSecret ? content.confirmBodySecrecy : content.confirmBody}</p>
      </ConfirmDialog>
    </form>
  )
}
