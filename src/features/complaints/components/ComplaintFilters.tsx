import { useId, useState } from 'react'

import type { TeamMember } from '@features/users'
import { Button, SelectField } from '@shared/components/ui'
import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { FilterOptions } from '../hooks/useComplaintFilters'
import {
  activeFilterCount,
  type ComplaintFilters as Filters,
  MINE,
  type Places,
  UNASSIGNED,
} from '../utils/complaintFilters'

const { filters: content } = COMPLAINTS_CONTENT

const FIELD_WIDTH = 'sm:w-56'

interface PlaceFieldsProps {
  places: Places
  filters: Filters
  onStateChange: (state: string) => void
  onCityChange: (state: string, city: string) => void
}

/** Estado, then Cidade. With a single state, only the city is asked: the state goes with it. */
const PlaceFields = ({
  places,
  filters,
  onStateChange,
  onCityChange,
}: PlaceFieldsProps) => {
  const states = [...places.keys()]
  const onlyState = states.length === 1 ? states[0] : undefined
  const state = onlyState ?? filters.state
  const cities = places.get(state) ?? []
  const cityCount = [...places.values()].flat().length

  return (
    <>
      {!onlyState && (
        <SelectField
          label={content.state}
          className={FIELD_WIDTH}
          value={filters.state}
          onChange={event => onStateChange(event.target.value)}
        >
          <option value=''>{content.allStates}</option>
          {states.map(name => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </SelectField>
      )}
      {cityCount > 1 && (
        <SelectField
          label={content.city}
          className={FIELD_WIDTH}
          value={filters.city}
          disabled={!state}
          hint={state ? undefined : content.cityHint}
          onChange={event => onCityChange(state, event.target.value)}
        >
          <option value=''>{content.allCities}</option>
          {cities.map(city => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </SelectField>
      )}
    </>
  )
}

interface AssigneeFieldProps {
  value: string
  people: FilterOptions['people']
  onChange: (assignee: string) => void
}

const AssigneeOptions = ({ people }: { people: readonly TeamMember[] }) => (
  <>
    <option value=''>{content.anyone}</option>
    <option value={MINE}>{content.mine}</option>
    <option value={UNASSIGNED}>{content.unassigned}</option>
    {people.map(person => (
      <option key={person.id} value={person.id}>
        {person.isDeactivated
          ? content.closedAccount(person.name)
          : person.name}
      </option>
    ))}
  </>
)

// While the team loads, a person from the address has no option yet: "Todos" would show over a
// list already filtered by them. The field waits, disabled, saying so.
const AssigneeField = ({ value, people, onChange }: AssigneeFieldProps) => (
  <SelectField
    label={content.assignee}
    className={FIELD_WIDTH}
    value={value}
    disabled={!people}
    onChange={event => onChange(event.target.value)}
  >
    {people ? (
      <AssigneeOptions people={people} />
    ) : (
      <option value={value}>{content.loadingPeople}</option>
    )}
  </SelectField>
)

interface ComplaintFiltersProps {
  filters: Filters
  options: FilterOptions
  onStateChange: (state: string) => void
  onCityChange: (state: string, city: string) => void
  onAssigneeChange: (assignee: string) => void
  onClear: () => void
}

/**
 * The list follows each choice: there is nothing to submit. On the phone the fields sit behind
 * a button, so the folders do not start a screen below; from the tablet on they are always open.
 */
export const ComplaintFilters = ({
  filters,
  options,
  onStateChange,
  onCityChange,
  onAssigneeChange,
  onClear,
}: ComplaintFiltersProps) => {
  const fieldsId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const active = activeFilterCount(filters)

  return (
    <div className='flex flex-col gap-3'>
      <Button
        variant='secondary'
        aria-expanded={isOpen}
        aria-controls={fieldsId}
        onClick={() => setIsOpen(open => !open)}
        className='self-start sm:hidden'
      >
        {active ? content.toggleCount(active) : content.toggle}
      </Button>
      <form
        id={fieldsId}
        role='search'
        aria-label={content.label}
        onSubmit={event => event.preventDefault()}
        className={cn(
          'flex-col gap-4 sm:flex sm:flex-row sm:flex-wrap sm:items-start',
          isOpen ? 'flex' : 'hidden'
        )}
      >
        {options.places && (
          <PlaceFields
            places={options.places}
            filters={filters}
            onStateChange={onStateChange}
            onCityChange={onCityChange}
          />
        )}
        {options.hasAssignee && (
          <AssigneeField
            value={filters.assignee}
            people={options.people}
            onChange={onAssigneeChange}
          />
        )}
        {active > 0 && (
          // Lined up with the selects, below their labels (text-sm line + gap): a hint under a
          // field must not push the others down, so the row aligns at the top.
          <Button variant='secondary' onClick={onClear} className='sm:mt-6.5'>
            {content.clear}
          </Button>
        )}
      </form>
    </div>
  )
}
