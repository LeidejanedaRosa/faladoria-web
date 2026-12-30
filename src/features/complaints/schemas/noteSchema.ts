import { z } from 'zod'

import { MAX_NOTE_LENGTH, NOTES_CONTENT } from '../data/notesContent'

const { errors } = NOTES_CONTENT

export const noteSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, errors.required)
    .max(MAX_NOTE_LENGTH, errors.tooLong),
})

export type NoteValues = z.infer<typeof noteSchema>
