import { Suspense } from 'react'

import { ROLE_LABELS } from '@features/auth'
import { ComplaintFile, useComplaintListFilter } from '@features/complaints'
import { LoadError } from '@shared/components/ui'
import { useDocumentMeta } from '@shared/hooks/useDocumentMeta'
import { useRecoveryFocus } from '@shared/hooks/useRecoveryFocus'
import { Outlet } from 'react-router-dom'

import { ComplaintCounts } from '../components/ComplaintCounts'
import { PANEL_CONTENT } from '../data/panelContent'
import { useComplaintCounts } from '../hooks/useComplaintCounts'
import { useIsComplaintOpen } from '../hooks/useIsComplaintOpen'
import { type PanelOutletContext, usePanelUser } from '../hooks/usePanelUser'

const { home } = PANEL_CONTENT

/**
 * The manager has no inbox: the tab totals are all their numbers. When those fail, the notice goes
 * above the file, and the list below keeps working.
 */
const ManagerComplaints = ({ user }: PanelOutletContext) => {
  const {
    data: counts,
    isError,
    refetch,
  } = useComplaintCounts(useComplaintListFilter(user))
  const { targetRef, isRetrying, retry } =
    useRecoveryFocus<HTMLDivElement>(refetch)

  return (
    <div
      ref={targetRef}
      tabIndex={-1}
      className='flex flex-col gap-4 focus:outline-none'
    >
      {(isRetrying || isError) && (
        <LoadError
          message={home.loadError}
          isRetrying={isRetrying}
          onRetry={() => void retry()}
        />
      )}
      <ComplaintFile viewer={user} countsByStatus={counts?.byStatus} />
    </div>
  )
}

const TeamComplaints = ({ user }: PanelOutletContext) => {
  const { data: counts } = useComplaintCounts(useComplaintListFilter(user))

  return (
    <>
      <ComplaintCounts />
      <ComplaintFile viewer={user} countsByStatus={counts?.byStatus} />
    </>
  )
}

/** Mounted only for someone with a city, so the counts are asked for only then. */
const HomeComplaints = ({ user }: PanelOutletContext) =>
  user.role === 'manager' ? (
    <ManagerComplaints user={user} />
  ) : (
    <TeamComplaints user={user} />
  )

// Mounted whenever no case is open: closing one puts the home's title back on the tab.
const HomeTitle = () => {
  useDocumentMeta({ title: home.metaTitle, robots: 'noindex, nofollow' })
  return null
}

/** The home. A case's drawer is a child route drawn over it. */
export const PanelHomePage = () => {
  const user = usePanelUser()
  const context: PanelOutletContext = { user }
  const isComplaintOpen = useIsComplaintOpen()

  const firstName = user.name.split(' ')[0]
  const cities =
    user.role === 'admin'
      ? home.allCities
      : user.assignedCities
          .map(({ city, state }) => `${city}/${state}`)
          .join(', ')
  // The API answers zeros, not an error, to someone without a city: say why, or the person
  // would think there are simply no complaints.
  const hasNoCity = user.role !== 'admin' && user.assignedCities.length === 0

  return (
    <div className='flex flex-col gap-8'>
      <header className='flex flex-col gap-1'>
        <h1 className='text-2xl font-bold text-slate-900 sm:text-3xl'>
          {home.greeting(firstName)}
        </h1>
        <p className='text-base text-slate-600'>
          {ROLE_LABELS[user.role]}
          {cities && ` · ${cities}`}
        </p>
      </header>
      {/* Without a city every number is zero: the notice says it all, and no request is made. */}
      {hasNoCity ? (
        <p className='rounded-xl border border-amber-300 bg-amber-50 p-4 text-base text-amber-900'>
          {home.noCities}
        </p>
      ) : (
        <HomeComplaints user={user} />
      )}
      {!isComplaintOpen && <HomeTitle />}
      {/* Its own boundary: the drawer's chunk loading keeps the list on screen. */}
      <Suspense fallback={null}>
        <Outlet context={context} />
      </Suspense>
    </div>
  )
}
