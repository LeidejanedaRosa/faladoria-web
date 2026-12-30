import { FormAlert, StatusFilter, StatusMessage } from '@shared/components/ui'
import { useDocumentMeta } from '@shared/hooks/useDocumentMeta'
import { listStatusOf } from '@shared/utils/listStatus'
import { useSearchParams } from 'react-router-dom'

import { CategoryList } from '../components/CategoryList'
import { AddCategoryForm } from '../components/forms/AddCategoryForm'
import { RemoveCategoryDialog } from '../components/RemoveCategoryDialog'
import { CATEGORIES_CONTENT } from '../data/categoriesContent'
import { useCategories } from '../hooks/useCategories'
import { useCategoryActions } from '../hooks/useCategoryActions'
import { categoryErrorMessage } from '../utils/categoryErrorMessage'

const content = CATEGORIES_CONTENT

export const CategoriesPage = () => {
  useDocumentMeta({ title: content.metaTitle, robots: 'noindex, nofollow' })
  const [searchParams] = useSearchParams()
  const status = listStatusOf(searchParams)
  // Only for the counts in the filter: the list reads the same cache.
  const active = useCategories('active')
  const removed = useCategories('removed')
  const { announcement, announce, listHeadingRef, removal, reactivation } =
    useCategoryActions()

  return (
    <div className='flex flex-col gap-8'>
      <header className='flex flex-col gap-2'>
        <h1 className='text-2xl font-bold text-slate-900 sm:text-3xl'>
          {content.title}
        </h1>
        <p className='max-w-3xl text-base text-slate-600'>{content.intro}</p>
      </header>

      <StatusMessage message={announcement} />

      <section aria-labelledby='add-category' className='flex flex-col gap-4'>
        <h2 id='add-category' className='text-lg font-semibold text-slate-900'>
          {content.add.heading}
        </h2>
        <div className='rounded-xl border border-slate-200 bg-white p-4 sm:p-5'>
          <AddCategoryForm onAdded={announce} />
        </div>
      </section>

      <section aria-labelledby='category-list' className='flex flex-col gap-4'>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <h2
            ref={listHeadingRef}
            id='category-list'
            tabIndex={-1}
            className='text-lg font-semibold text-slate-900 focus:outline-none'
          >
            {content.list.heading}
          </h2>
          <StatusFilter
            label={content.list.tabsLabel}
            labels={content.list}
            current={status}
            counts={{
              active: active.data?.length,
              removed: removed.data?.length,
            }}
          />
        </div>
        <FormAlert message={categoryErrorMessage(reactivation.error)} />
        <CategoryList
          key={status}
          status={status}
          onAnnounce={announce}
          onRemove={removal.open}
          onReactivate={reactivation.run}
          reactivatingId={reactivation.pendingId}
        />
      </section>

      <RemoveCategoryDialog
        category={removal.target}
        isRemoving={removal.isPending}
        error={categoryErrorMessage(removal.error)}
        onConfirm={removal.confirm}
        onCancel={removal.cancel}
        returnFocusRef={removal.returnFocusRef}
      />
    </div>
  )
}
