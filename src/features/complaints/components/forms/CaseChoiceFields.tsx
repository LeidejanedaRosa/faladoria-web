import type { ReactNode } from 'react'

import type { Category } from '@features/complaint-categories'
import {
  type OccurrencePlace,
  PLACE_TYPE_LABELS,
} from '@features/occurrence-places'
import { SelectField } from '@shared/components/ui'
import { PANEL_ROUTES } from '@shared/data/routes'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { cityLabel, MODERATION_CONTENT } from '../../data/moderationContent'
import type { PublishValues } from '../../schemas/moderationSchemas'
import type { ServedCity } from '../../services/complaintsApi'
import { cityKeyOf } from '../../utils/cityKey'

const { publish: content } = MODERATION_CONTENT

/** A list still loading, failed, or empty: what to say under its select. */
export interface ListState<T> {
  items: readonly T[] | undefined
  isError: boolean
  onRetry: () => void
}

interface CaseChoiceFieldsProps {
  register: UseFormRegister<PublishValues>
  errors: FieldErrors<PublishValues>
  cities: readonly ServedCity[]
  city: ServedCity | undefined
  categories: ListState<Category>
  places: ListState<OccurrencePlace>
  /** Only the admin edits the lists: the others are told to ask her. */
  isAdmin: boolean
  /** A place belongs to one city: another city clears it. */
  onCityChange: () => void
}

const SettingsHint = ({ href, isAdmin }: { href: string; isAdmin: boolean }) =>
  isAdmin ? (
    <a
      href={href}
      target='_blank'
      rel='noreferrer'
      className='text-purple-dark font-medium underline'
    >
      {content.addInSettings} {content.newTab}
    </a>
  ) : (
    content.askAdmin
  )

/** Under a list's select: a retry when it failed, the way to fill it when it is empty. */
const listHint = <T,>(list: ListState<T>, empty: ReactNode) => {
  if (list.isError) {
    return (
      <span className='flex flex-wrap items-center gap-x-2'>
        {content.listError}
        <button
          type='button'
          onClick={list.onRetry}
          className='text-purple-dark min-h-11 font-medium underline lg:min-h-0'
        >
          {content.retry}
        </button>
      </span>
    )
  }
  return list.items?.length === 0 ? empty : undefined
}

const placeholderOf = <T,>(list: ListState<T>, placeholder: string) =>
  list.items ? placeholder : content.loadingList

type FieldProps = Omit<CaseChoiceFieldsProps, 'cities' | 'onCityChange'>

const CategoryField = ({
  register,
  errors,
  categories,
  isAdmin,
}: FieldProps) => (
  <SelectField
    label={content.category}
    error={errors.categoryId?.message}
    aria-required
    hint={listHint(
      categories,
      <>
        {content.noCategories}{' '}
        <SettingsHint href={PANEL_ROUTES.categories} isAdmin={isAdmin} />
      </>
    )}
    {...register('categoryId')}
  >
    <option value=''>
      {placeholderOf(categories, content.categoryPlaceholder)}
    </option>
    {categories.items?.map(category => (
      <option key={category.id} value={category.id}>
        {category.name}
      </option>
    ))}
  </SelectField>
)

/** The places of the chosen city only: with no city yet, there is nothing to list. */
const PlaceField = ({
  register,
  errors,
  city,
  places,
  isAdmin,
}: FieldProps) => {
  const hint = city
    ? listHint(
        places,
        <>
          {content.noPlaces(city.city)}{' '}
          <SettingsHint
            href={`${PANEL_ROUTES.places}?${new URLSearchParams({ estado: city.state, cidade: city.city })}`}
            isAdmin={isAdmin}
          />
        </>
      )
    : content.placeNeedsCity
  return (
    <SelectField
      label={content.place}
      error={errors.occurrencePlaceId?.message}
      aria-required
      hint={hint}
      {...register('occurrencePlaceId')}
    >
      <option value=''>
        {city
          ? placeholderOf(places, content.placePlaceholder)
          : content.placePlaceholder}
      </option>
      {city &&
        places.items?.map(place => (
          <option key={place.id} value={place.id}>
            {place.name} · {PLACE_TYPE_LABELS[place.type]}
          </option>
        ))}
    </SelectField>
  )
}

/** City, classification and place: chosen from the admin's lists, by id. */
export const CaseChoiceFields = ({
  cities,
  onCityChange,
  ...fieldProps
}: CaseChoiceFieldsProps) => (
  <div className='grid gap-4 sm:grid-cols-2'>
    <SelectField
      label={content.city}
      error={fieldProps.errors.cityKey?.message}
      aria-required
      className='sm:col-span-2'
      {...fieldProps.register('cityKey', { onChange: onCityChange })}
    >
      <option value=''>{content.cityPlaceholder}</option>
      {cities.map(served => (
        <option key={cityKeyOf(served)} value={cityKeyOf(served)}>
          {cityLabel(served)}
        </option>
      ))}
    </SelectField>
    <CategoryField {...fieldProps} />
    <PlaceField {...fieldProps} />
  </div>
)
