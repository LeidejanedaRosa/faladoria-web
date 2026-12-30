import { type FormEvent, useRef, useState } from 'react'

import { useCaseAssignees } from '@features/users'

import { ASSIGNMENT_CONTENT as content } from '../data/assignmentContent'
import type { ServedCity } from '../services/complaintsApi'
import {
  assignmentErrorMessage,
  isInvalidAssignee,
} from '../utils/assignmentErrorMessage'
import type { Assignment } from './useAssignment'

interface ReassignFormOptions {
  city: ServedCity
  currentId: string | undefined
  reassign: Assignment['reassign']
}

/** The choice of assistant, and what the answer means for it. */
export const useReassignForm = ({
  city,
  currentId,
  reassign,
}: ReassignFormOptions) => {
  const people = useCaseAssignees(city, true)
  const [chosen, setChosen] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [passedTo, setPassedTo] = useState('')
  const selectRef = useRef<HTMLSelectElement>(null)
  const options = people.data?.filter(person => person.id !== currentId)

  // The chosen person left the list (another admin gave them the case): the field shows nothing,
  // so it keeps nothing, or the choice would come back by itself when they return.
  if (chosen && options && !options.some(option => option.id === chosen)) {
    setChosen('')
  }

  const choose = (id: string) => {
    setChosen(id)
    setFieldError('')
    if (!reassign.isPending) reassign.reset()
  }

  const fail = (message: string) => {
    setFieldError(message)
    selectRef.current?.focus()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const person = options?.find(option => option.id === chosen)
    if (!person) return fail(content.choosePerson)
    setFieldError('')
    setPassedTo('')
    reassign.mutate(person.id, {
      onSuccess: () => {
        setChosen('')
        setPassedTo(content.passed(person.name))
      },
      onError: error => {
        if (!isInvalidAssignee(error)) return
        void people.refetch()
        setChosen('')
        fail(content.errors.INVALID_ASSIGNEE)
      },
    })
  }

  const formError = isInvalidAssignee(reassign.error)
    ? undefined
    : assignmentErrorMessage(reassign.error)

  return {
    people,
    options,
    chosen,
    choose,
    error: fieldError || formError,
    passedTo,
    selectRef,
    submit,
  }
}
