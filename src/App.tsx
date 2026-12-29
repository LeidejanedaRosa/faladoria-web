import { lazy, Suspense } from 'react'

import { AUTH_ROUTES } from '@features/auth'
import {
  HomePage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsOfUsePage,
} from '@features/landing'
import { GROUP_ROUTES, NEW_ACCOUNT_SEGMENT } from '@features/users'
import { ErrorBoundary } from '@shared/components/error'
import { GUIDE_ROUTES, PANEL_ROUTES } from '@shared/data'
import { Route, Routes } from 'react-router-dom'

// Intentional: imports from internal feature paths to enable per-page code splitting.
// Importing from the feature barrel (features/guide) would bundle both pages into
// the same chunk, defeating the purpose of lazy loading.
const GuidePage = lazy(() =>
  import('./features/guide/pages/GuidePage').then(m => ({
    default: m.GuidePage,
  }))
)

const GuideCategoryPage = lazy(() =>
  import('./features/guide/pages/GuideCategoryPage').then(m => ({
    default: m.GuideCategoryPage,
  }))
)

const GuideArticlePage = lazy(() =>
  import('./features/guide/pages/GuideArticlePage').then(m => ({
    default: m.GuideArticlePage,
  }))
)

// The panel lives in its own chunks: a visitor of the public site never downloads it.
const AuthPage = lazy(() =>
  import('./features/auth/pages/AuthPage').then(m => ({
    default: m.AuthPage,
  }))
)

const PanelRoot = lazy(() =>
  import('./features/panel/pages/PanelRoot').then(m => ({
    default: m.PanelRoot,
  }))
)

const PanelHomePage = lazy(() =>
  import('./features/panel/pages/PanelHomePage').then(m => ({
    default: m.PanelHomePage,
  }))
)

const ComplaintDrawerPage = lazy(() =>
  import('./features/complaints/pages/ComplaintDrawerPage').then(m => ({
    default: m.ComplaintDrawerPage,
  }))
)

const PanelFoldersLayout = lazy(() =>
  import('./features/panel/components/PanelFoldersLayout').then(m => ({
    default: m.PanelFoldersLayout,
  }))
)

const TeamRoute = lazy(() =>
  import('./features/users/pages/TeamRoute').then(m => ({
    default: m.TeamRoute,
  }))
)

const AccountDrawerPage = lazy(() =>
  import('./features/users/pages/AccountDrawerPage').then(m => ({
    default: m.AccountDrawerPage,
  }))
)
const NewAccountDrawerPage = lazy(() =>
  import('./features/users/pages/NewAccountDrawerPage').then(m => ({
    default: m.NewAccountDrawerPage,
  }))
)

const PlacesRoute = lazy(() =>
  import('./features/occurrence-places/pages/PlacesRoute').then(m => ({
    default: m.PlacesRoute,
  }))
)
const CategoriesRoute = lazy(() =>
  import('./features/complaint-categories/pages/CategoriesRoute').then(m => ({
    default: m.CategoriesRoute,
  }))
)
const ServiceAreasRoute = lazy(() =>
  import('./features/service-areas/pages/ServiceAreasRoute').then(m => ({
    default: m.ServiceAreasRoute,
  }))
)

function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className='min-h-screen' />}>
        <Routes>
          <Route path='/' element={<HomePage />} />
          <Route path={GUIDE_ROUTES.root} element={<GuidePage />} />
          <Route
            path={`${GUIDE_ROUTES.root}/:categorySlug`}
            element={<GuideCategoryPage />}
          />
          <Route
            path={`${GUIDE_ROUTES.root}/:categorySlug/:articleSlug`}
            element={<GuideArticlePage />}
          />
          <Route
            path='/politica-de-privacidade'
            element={<PrivacyPolicyPage />}
          />
          <Route path='/termos-de-uso' element={<TermsOfUsePage />} />
          {/* Same element type on both: React keeps the card mounted, and it slides. */}
          <Route path={AUTH_ROUTES.login} element={<AuthPage mode='login' />} />
          <Route
            path={AUTH_ROUTES.changePassword}
            element={<AuthPage mode='changePassword' />}
          />
          <Route path={PANEL_ROUTES.root} element={<PanelRoot />}>
            <Route element={<PanelFoldersLayout />}>
              <Route element={<PanelHomePage />}>
                <Route index />
                <Route
                  path={`${PANEL_ROUTES.complaints}/:complaintId`}
                  element={<ComplaintDrawerPage />}
                />
              </Route>
              {(['team', 'managers'] as const).map(group => (
                <Route
                  key={group}
                  path={GROUP_ROUTES[group]}
                  element={<TeamRoute group={group} />}
                >
                  <Route
                    path={NEW_ACCOUNT_SEGMENT}
                    element={<NewAccountDrawerPage />}
                  />
                  <Route path=':userId' element={<AccountDrawerPage />} />
                </Route>
              ))}
            </Route>
            <Route
              path={PANEL_ROUTES.serviceAreas}
              element={<ServiceAreasRoute />}
            />
            <Route
              path={PANEL_ROUTES.categories}
              element={<CategoriesRoute />}
            />
            <Route path={PANEL_ROUTES.places} element={<PlacesRoute />} />
          </Route>
          <Route path='*' element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default App
