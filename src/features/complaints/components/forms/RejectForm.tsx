import { useState } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button, ConfirmDialog, TextAreaField } from '@shared/components/ui'
import { useForm } from 'react-hook-form'

import { MODERATION_CONTENT } from '../../data/moderationContent'
import type { Moderation } from '../../hooks/useModeration'
import {
  rejectSchema,
  type RejectValues,
} from '../../schemas/moderationSchemas'
import { moderationErrorMessage } from '../../utils/moderationErrorMessage'

const { reject: content } = MODERATION_CONTENT

interface RejectFormProps {
  reject: Moderation['reject']
}

/** Turning a case down cannot be undone, so it asks first. */
export const RejectForm = ({ reject }: RejectFormProps) => {
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<RejectValues>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { reason: '' },
  })
  const [isAsking, setIsAsking] = useState(false)

  const confirm = () => reject.mutate(getValues('reason').trim())

  return (
    <form
      noValidate
      onSubmit={event =>
        void handleSubmit(() => {
          reject.reset()
          setIsAsking(true)
        })(event)
      }
      className='flex flex-col gap-4'
    >
      <TextAreaField
        label={content.reason}
        hint={content.reasonHint}
        error={errors.reason?.message}
        aria-required
        rows={3}
        {...register('reason')}
      />
      <Button type='submit' variant='secondary' className='self-start'>
        {content.submit}
      </Button>
      <ConfirmDialog
        isOpen={isAsking}
        title={content.confirmTitle}
        confirmLabel={content.confirm}
        confirmingLabel={content.confirming}
        cancelLabel={content.cancel}
        isConfirming={reject.isPending}
        error={moderationErrorMessage(reject.error)}
        onConfirm={confirm}
        onCancel={() => setIsAsking(false)}
      >
        <p>{content.confirmBody}</p>
      </ConfirmDialog>
    </form>
  )
}
