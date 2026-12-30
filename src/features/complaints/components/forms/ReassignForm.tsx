import { useCaseAssignees } from '@features/users'
import { Button, SelectField, StatusMessage } from '@shared/components/ui'
import { PANEL_ROUTES } from '@shared/data/routes'

import { ASSIGNMENT_CONTENT as content } from '../../data/assignmentContent'
import { cityLabel } from '../../data/moderationContent'
import type { Assignment } from '../../hooks/useAssignment'
import { useReassignForm } from '../../hooks/useReassignForm'
import type { ServedCity } from '../../services/complaintsApi'

interface ReassignFormProps {
  city: ServedCity
  currentId: string | undefined
  reassign: Assignment['reassign']
}

const peopleHint = (
  people: ReturnType<typeof useCaseAssignees>,
  options: readonly { id: string }[] | undefined,
  city: ServedCity
) => {
  if (people.isError && !people.data) {
    return (
      <span className='flex flex-wrap items-center gap-x-2'>
        {content.peopleError}
        <button
          type='button'
          onClick={() => void people.refetch()}
          className='text-purple-dark min-h-11 font-medium underline lg:min-h-0'
        >
          {content.retry}
        </button>
      </span>
    )
  }
  // The list on screen, without who has the case: she may be the only one in the city.
  if (options?.length === 0) {
    const nobody =
      people.data?.length === 0 ? content.nobodyServes : content.nobodyElse
    return (
      <>
        {nobody(cityLabel(city))}{' '}
        <a
          href={PANEL_ROUTES.team}
          target='_blank'
          rel='noreferrer'
          className='text-purple-dark font-medium underline'
        >
          {content.addAccount} {content.newTab}
        </a>
      </>
    )
  }
  return content.passHint(cityLabel(city))
}

/** The admin hands the case to an assistant of its city. A controlled select: the person chosen
 * leaves the list once the case is with her, and the field must not keep a value it no longer
 * shows. */
export const ReassignForm = ({
  city,
  currentId,
  reassign,
}: ReassignFormProps) => {
  const {
    people,
    options,
    chosen,
    setChosen,
    error,
    passedTo,
    selectRef,
    submit,
  } = useReassignForm({ city, currentId, reassign })

  return (
    <div className='flex flex-col gap-3'>
      <form
        noValidate
        onSubmit={submit}
        className='flex flex-col gap-3 sm:flex-row sm:items-start'
      >
        <SelectField
          ref={selectRef}
          label={content.passTo}
          hint={peopleHint(people, options, city)}
          error={error}
          aria-required
          value={chosen}
          onChange={event => setChosen(event.target.value)}
          className='sm:flex-1'
        >
          <option value=''>
            {options ? content.passPlaceholder : content.loadingPeople}
          </option>
          {options?.map(person => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </SelectField>
        <Button
          type='submit'
          variant='secondary'
          isLoading={reassign.isPending}
          loadingText={content.passing}
          className='self-start sm:mt-[1.625rem]'
        >
          {content.pass}
        </Button>
      </form>
      <StatusMessage message={passedTo} />
    </div>
  )
}
