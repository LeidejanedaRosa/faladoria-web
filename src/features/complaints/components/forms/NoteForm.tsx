import { useState } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import {
  Button,
  FormAlert,
  StatusMessage,
  TextAreaField,
} from '@shared/components/ui'
import { isSameDraft } from '@shared/utils/isSameDraft'
import { useForm } from 'react-hook-form'

import { NOTES_CONTENT as content } from '../../data/notesContent'
import { useAddNote } from '../../hooks/useCaseNotes'
import { noteSchema, type NoteValues } from '../../schemas/noteSchema'
import { noteErrorMessage } from '../../utils/notesErrorMessage'

/** A note for the team. The field stays editable while it saves, and what was typed since stays. */
export const NoteForm = ({ complaintId }: { complaintId: string }) => {
  const mutation = useAddNote(complaintId)
  const [saved, setSaved] = useState('')
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<NoteValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: { text: '' },
  })

  const submit = handleSubmit(({ text }) => {
    const sent = getValues()
    mutation.mutate(text, {
      onSuccess: () => {
        setSaved(content.saved)
        if (isSameDraft(sent, getValues())) reset()
      },
    })
  })

  return (
    <form
      noValidate
      onSubmit={event => {
        setSaved('')
        void submit(event)
      }}
      className='flex flex-col gap-3'
    >
      <TextAreaField
        label={content.note}
        hint={content.noteHint}
        error={errors.text?.message}
        aria-required
        rows={3}
        {...register('text', {
          onChange: () => {
            if (!mutation.isPending) mutation.reset()
          },
        })}
      />
      <FormAlert message={noteErrorMessage(mutation.error)} />
      <Button
        type='submit'
        variant='secondary'
        isLoading={mutation.isPending}
        loadingText={content.submitting}
        className='self-start'
      >
        {content.submit}
      </Button>
      <StatusMessage message={saved} />
    </form>
  )
}
