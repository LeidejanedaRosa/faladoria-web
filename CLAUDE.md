# Claude - Assistance Guidelines

## Project Overview

**Faladoria** is a product with a public landing page and administrative backoffice (dashboard), using WhatsApp as the operation channel. It serves as a mediation channel between SUS (Brazilian public health system) users and health managers to solve problems.

### Application Modules

- **Landing**: Public-facing marketing page
- **Auth**: Admin authentication (login)
- **Dashboard (Backoffice)**: Administrative area for health managers (requires authentication)

## Tech Stack

- React
- Vite
- TanStack Query (server state)
- React Hook Form + Zod (forms and validation)
- TypeScript
- Tailwind CSS
- Path Aliases
- Husky (git hooks)
- ESLint
- Prettier
- Sentry (error tracking)
- Playwright (E2E testing)
- Vitest (unit testing)

## Project Structure

### Current Structure

The feature-based architecture with `shared/` is already in place and must be maintained going forward:

```
src/
├── features/
│   ├── landing/           # Public landing page
│   │   ├── components/
│   │   │   └── sections/  # Page sections (Hero, Problem, Solution, etc.)
│   │   ├── data/          # Section content (heroContent, faqContent, etc.)
│   │   ├── hooks/         # Transparency board queries (TanStack Query)
│   │   ├── services/      # Calls to the API's public routes
│   │   ├── utils/         # Pure board rules (stat cards, public day format)
│   │   ├── pages/         # HomePage, LegalPageLayout, NotFoundPage
│   │   └── index.ts       # Public API (the eager pages App.tsx routes to)
│   ├── guide/             # Guia do SUS feature
│   │   ├── components/
│   │   ├── data/
│   │   └── pages/
│   ├── auth/              # Panel login and password change (/dashboard/entrar, /trocar-senha); index.ts exports AUTH_ROUTES, ROLE_LABELS, accessKey
│   │   ├── components/    # AuthLayout (sliding card), Login/ChangePassword cards, forms, RequirePanelSession (guard)
│   │   ├── data/          # authContent (copy, routes), passwordRules, roleLabels, sessionQueryKey
│   │   ├── hooks/         # useSession, useSignIn, useChangePassword(Form), useSignOut
│   │   ├── pages/         # AuthPage (one page, two modes)
│   │   ├── schemas/       # Zod schemas for the forms
│   │   ├── services/      # Calls to /api/auth/*
│   │   └── utils/         # authErrorMessage (API code → Portuguese text), renewSession (clears the cache on sign-in), accessKey (who sees what: a change clears the cache and restarts the panel), clearOthersData, returnPath
│   ├── panel/             # Panel shell (layout, menu) and home page (/dashboard)
│   │   ├── components/    # PanelLayout, PanelHeader (person badge), PanelSidebar (logo, nav, sign out; sidebar and phone menu), PanelNav (main + settings groups), PanelMobileMenu, PanelFoldersLayout (parent route: admin's folders + page), PanelFolders, ComplaintCounts, RequireRole
│   │   ├── data/          # panelContent (copy)
│   │   ├── hooks/         # usePanelUser (outlet context), useComplaintCounts, useIsComplaintOpen
│   │   ├── pages/         # PanelRoot (guard + layout), PanelHomePage
│   │   ├── services/      # Calls to /api/complaints/counts
│   │   ├── utils/         # initialsOf
│   │   └── index.ts       # Public API for other features (RequireRole, usePanelUser, PanelOutletContext)
│   ├── complaint-categories/ # Classifications (/dashboard/classificacoes, admin only): add, rename, remove, reactivate
│   │   ├── components/    # list, row, remove dialog; forms/ (add, rename)
│   │   ├── data/          # categoriesContent (MAX_CATEGORY_NAME_LENGTH)
│   │   ├── hooks/         # useCategories, mutations and useCategoryActions (thin wrappers over shared useListMutation / useListActions)
│   │   ├── pages/         # CategoriesPage, CategoriesRoute (RequireRole + page, one lazy chunk)
│   │   ├── schemas/       # categoryNameSchema
│   │   ├── services/      # /api/complaint-categories/*
│   │   ├── utils/         # categoryErrorMessage
│   │   └── index.ts       # Public API for other features (useCategories, Category)
│   ├── occurrence-places/ # Places of care per served city (/dashboard/locais?estado=&cidade=, admin only): add, edit, remove, reactivate
│   │   ├── components/    # CityPlaces (one city's add form + list, remounted per city), list, row, remove dialog; forms/ (add, edit, PlaceFields: name, type, neighborhood)
│   │   ├── data/          # placesContent (cityLabel, PLACE_TYPE_LABELS, length limits)
│   │   ├── hooks/         # useOccurrencePlaces (by city and status, can wait for a city), mutations, usePlaceActions, useSelectedCity (city in the address, first served city otherwise)
│   │   ├── pages/         # PlacesPage (served cities → city picker), PlacesRoute (RequireRole + page, one lazy chunk)
│   │   ├── schemas/       # placeDetailsSchema (type starts as '')
│   │   ├── services/      # /api/occurrence-places/* (PLACE_TYPES)
│   │   ├── utils/         # placeErrorMessage
│   │   └── index.ts       # Public API for other features (useOccurrencePlaces, PLACE_TYPE_LABELS, OccurrencePlace)
│   ├── service-areas/     # Served cities (/dashboard/cidades, admin only)
│   │   ├── components/    # list, row, remove dialog; forms/ (add, edit, CityFields: state + IBGE city)
│   │   ├── data/          # serviceAreasContent, brazilianStates
│   │   ├── hooks/         # useServiceAreas (can be disabled for who may not read it), mutations, useIbgeCities, useAccountsInCity, actions
│   │   ├── pages/         # ServiceAreasPage, ServiceAreasRoute (RequireRole + page, one lazy chunk)
│   │   ├── schemas/       # cityLocationSchema
│   │   ├── services/      # /api/service-areas/*, IBGE localities
│   │   ├── utils/         # serviceAreaErrorMessage
│   │   └── index.ts       # Public API for other features (useServiceAreas, ServiceArea)
│   ├── users/             # Accounts: team and managers folders (/dashboard/equipe, /dashboard/gestores), each with drawers at /:userId and /nova, admin only
│   │   ├── components/    # AccountList/Item, FilteredAccountList, AccountFilters (state → city → search), StatusBadge, LoadError, NewAccountForm, AccountSection, AccountDetailsForm, AccountCitiesField, PasswordSection, AccessSection, RoleField (+ FixedRole), CityTagsField, TemporaryPasswordDialog, HistorySection (staff-actions history with account and city names)
│   │   ├── data/          # usersContent, accountRules, accountGroups (which roles each folder holds, folder and drawer routes)
│   │   ├── hooks/         # useUsers/useUser/useActiveAccountCounts, useTeamMembers (admins and assistants, for the complaints filter), useCaseAssignees (active assistants of a case's city, to pass it on), useCreateUser, useUpdateUser, useAccountMutations (reset, deactivate/reactivate), usersCache, useNewAccountForm, useNewAccountFlow, useAccountDetailsForm, usePasswordResetFlow, useAccessFlow, useCloseDrawer, useFolderContext, useAccountFilters (filters in the address)
│   │   ├── pages/         # TeamPage/TeamRoute (folder list + <Outlet> for the drawers, RequireRole), AccountDrawerPage (Dados / Acesso tabs), NewAccountDrawerPage (one lazy chunk each)
│   │   ├── schemas/       # accountFields (shared rules), newAccountSchema, accountDetailsSchema
│   │   ├── services/      # /api/users, /api/users/:id/{update,reset-password,deactivate,reactivate}
│   │   ├── utils/         # userErrorMessage, fieldOfApiError, accountChanges, accountFilters
│   │   └── index.ts       # Public API for other features (useActiveAccountCounts, useTeamMembers, AccountGroup) and for App.tsx's routes (GROUP_ROUTES, NEW_ACCOUNT_SEGMENT)
│   ├── staff-actions/     # Staff action log (GET /api/staff-actions): ActionHistory, shown in the account drawer's Acesso tab
│   │   ├── components/    # ActionHistory (states, load more), ActionDays (one heading per day), ActionItem (time, text, badge)
│   │   ├── data/          # staffActionsContent (ACTION_TEXTS: one text per logged route)
│   │   ├── services/      # /api/staff-actions (by actorId, cursor pages)
│   │   ├── utils/         # describeAction (text + outcome, target names), groupByDay (Brasília time)
│   │   ├── useStaffActions.ts  # Infinite query by cursor
│   │   └── index.ts       # Public API (ActionHistory, TargetNames): the caller hands in the names of accounts and cities
│   ├── complaints/        # Complaints file on the panel home: one folder tab per status group, the filters (place and assignee, in the address), the open folder's list (GET /api/complaints), and a case's drawer (/dashboard/reclamacoes/:complaintId) with Resumo and Conversa tabs (messages and attachments), and Tratar on a case in progress, for the team and the manager (who has it: take or pass it on; publish or reject while open; move a published case on; for the admin, correct the classification; for the team only, internal notes and sharing the name of a person who asked for secrecy; the team keeps Tratar on a resolved case)
│   │   ├── components/    # ComplaintFile (tabs + panel; gets the viewer and counts as props), ComplaintFilters (state → city → assignee; behind a toggle on the phone), StatusTabs (folder tabs, scroll to the open one), ComplaintList, ComplaintItem, ComplaintStatusBadge, TeamSummary / ManagerSummary (drawer), DetailList, ComplaintConversation (thread + reply, keeps the draft), ConversationThread, ConversationAttachment (opens a file on the click: image, audio, video in the bubble, document download), ConversationReply (24h WhatsApp window), ComplaintTreatment (Tratar tab), ComplaintAssignee (who has the case, take it), ComplaintModeration (publish and reject, then where the case went), ComplaintStatusChange (move a published case on; owns the mutation), ActionOutcome (what an action did, takes the focus), ComplaintNotes (team only: write a note, the list newest first), IdentitySharing (secrecy cases: share the name with consent, undo), ComplaintCorrection (admin: the curation and the button that opens its form; owns the mutation), ServedCitiesGate (loads the served cities before a curation form); forms/ (ReassignForm, controlled select; StatusChangeForm, StatusTargetField: radios for the moves the API takes; CurationFields (texts + CaseChoiceFields: city, classification and place from the admin's lists), PublishForm and CorrectionForm (the same fields, their own buttons); RejectForm, asks first; NoteForm)
│   │   ├── data/          # complaintsContent, moderationContent (texts and API limits), assignmentContent, statusChangeContent (texts, limits, the board's standard texts), notesContent (notes and name sharing), correctionContent, statusGroups (which statuses each folder holds; the manager's folders; ONGOING_STATUSES; NEXT_STATUSES, the backend's transitions), complaintRoutes
│   │   ├── hooks/         # useComplaints (cursor pages per folder), useComplaint (one case), useStatusTab (?situacao= in the address), useComplaintFilters (?estado=&cidade=&responsavel=, options per role) and useComplaintListFilter (the same filter for the folder counts), useMarkAsRead (POST /read with seenUntil once the news is on screen), useSendMessage, useSendInvite, useOpenAttachment (a fresh link on each click), useInviteFlow (invite + outcome), useFocusRescue (focus to the reply area when a reload removes the pressed control), useServedCities (public route), useModeration (approve, reject), useAssignment (claim, reassign), useReassignForm, useCurationForm (publish: city from the informed one, texts start empty; correct: starts as published, sends nothing unchanged; puts a choice back once its list arrives), useCorrection, useStatusChange, useStatusChangeForm (re-checks the choice, asks before "Resolvida"), useCaseNotes (add a note; share and revoke the name)
│   │   ├── schemas/       # moderationSchemas (publish, reject), statusChangeSchema, noteSchema
│   │   ├── pages/         # ComplaintDrawerPage (lazy chunk, child route of the panel home)
│   │   ├── services/      # /api/complaints, /api/complaints/:id, /api/complaints/read, /api/complaints/messages, /api/complaints/invite, /api/complaints/attachments/access, /api/complaints/{approve,reject,claim,reassign,start-progress,mark-unresolved,resolve,update-curated-data,notes,share-identity,revoke-identity-sharing}, /api/public/service-areas
│   │   ├── utils/         # complaintFilters (valid values, filter → API query), describeComplaint (title, place, assignee), formatReceivedAt (Brasília time), formatPhone, conversationOf (WhatsApp entries, the complaint first), sendErrorMessage, inviteErrorMessage, attachmentLink (https only, error text), cityKey (state/city select value, served city of the informed one), moderationErrorMessage, vanishedChoices, caseCity (curated city, else the informed one), assignmentErrorMessage, statusChangeErrorMessage (a name in the public message goes to the field), notesOf (the team's notes, newest first), notesErrorMessage, curationValues (the form's values of a published curation, same-curation check)
│   │   └── index.ts       # Public API (ComplaintFile, useComplaintListFilter)
│   └── notifications/     # future: one feature per API domain
└── shared/
    ├── components/
    │   ├── ui/            # Reusable UI (icons, AccessibleLink, WhatsAppCTA, Button, TextField, TextAreaField, PasswordField, SelectField (hint can hold a link), Combobox, ConfirmDialog, Drawer, Tabs (badge, default tab, onSelect), FormAlert, StatusMessage (can be screen-reader only), LoadError, LoadMore, StatusFilter (Ativas/Removidas links), EmptyList (focusable empty message), SaveCancelActions)
    │   ├── layout/        # Header, Footer, Container, PageShell
    │   ├── error/         # ErrorBoundary, SectionErrorFallback
    │   └── seo/           # JsonLdScript, BreadcrumbSchema
    ├── data/              # Global constants (COMPANY_INFO, structuredData, PANEL_ROUTES, UI_CONTENT, etc.)
    ├── hooks/             # Shared hooks (useDocumentMeta, useFocusTrap, useRecoveryFocus, useLoadMoreFocus, useCloseToList, useSidebar, useCombobox, useModalDialog, useListMutation and useListActions (the admin lists: refetch on change, remove/reactivate with focus), etc.)
    ├── lib/               # Sentry, api/ (HTTP client for faladoria-backend)
    ├── types/
    └── utils/             # cn, slugify, formatPercentage, reportWebVitals, normalizeForSearch, rankMatches, joinIds, mergeRefs, isFocusLost, formatDay (Brasília day), isSameDraft (keep what was typed during a save), listStatus (?situacao=removidas, searchWithStatus keeps the rest of the address)
```

**Splitting criterion**: If only one feature uses it → goes into that feature. If two or more features use it → goes into `shared/`.

**Cross-feature imports**: a feature uses another only through that feature's `index.ts` (e.g. `@features/service-areas`), never its internal folders. Data a feature owns (its query and cache) stays in it and is exported there, instead of moving to `shared/`.

**Internal subfolder criterion**: Features organize their `components/` directory based on the nature of their components — not by count:

| Subfolder              | When to use                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `components/sections/` | Components that are vertical page-layout blocks (Hero, Problem, CTA, etc.)                        |
| `components/forms/`    | When the feature has multiple distinct form components                                            |
| `components/` (flat)   | Components that don't share a common structural role — keep flat until a natural grouping emerges |

Add a `hooks/` subdirectory only when the feature has more than one custom hook. A single hook lives directly in the feature root (e.g., `features/guide/useGuide.ts`), alongside `index.ts`. The panel features (`auth/` and the ones to come) have `hooks/` because they have several hooks by nature.

## Naming Conventions

### Language

- **Portuguese**: User-facing text (UI labels, messages, content), everything under `docs/`, and
  PR descriptions
- **English**: Everything else — code, variables, functions, comments, commit messages, PR titles,
  `README.md` and this file

### Code Conventions

- **Files**: PascalCase for components (`Button.tsx`), camelCase for utilities (`cn.ts`)
- **Components**: PascalCase (`ErrorBoundary`, `JsonLdScript`)
- **Functions/Variables**: camelCase (`reportWebVitals`, `companyInfo`)
- **Types/Interfaces**: PascalCase (`AccessibilityProps`)
- **Constants**: SCREAMING_SNAKE_CASE for true constants, camelCase for config objects
- **Test files**: `__tests__/ComponentName.test.tsx` pattern

## Code Development Principles

### Always follow:

- **Clean Code** and **SOLID**. In this codebase SOLID mostly means: one responsibility per
  component and hook, server state in TanStack Query hooks (not in components), and a feature
  reaching another only through its `index.ts`.
- **Semantic HTML, accessibility (WCAG 2.2) and SEO** on every page and component.

## Testing Strategy

### Unit Tests (Vitest)

- **Required**: All custom hooks
- **Required**: Critical business logic and utilities
- **Required**: Complex component logic
- Location: `__tests__/` folder alongside components
- File naming: `ComponentName.test.tsx` or `utilityName.test.ts`
- Use `@testing-library/react` for component rendering
- Mock external dependencies (APIs, services), never internal logic

#### When to write unit tests

| Scenario                                                                  | Unit test?      |
| ------------------------------------------------------------------------- | --------------- |
| Custom hooks with state/effects                                           | Yes             |
| Utility functions with logic                                              | Yes             |
| Components with conditional rendering, user interaction, or derived state | Yes             |
| Pure presentational components (no logic, no hooks, no interactions)      | No — prefer E2E |
| Data constants / static config objects                                    | No              |

### E2E Tests (Playwright)

- Location: `tests/` directory, organized by domain (`tests/seo/`, `tests/sections/`, etc.)
- File naming: `kebab-case.spec.ts` (e.g., `hero-section.spec.ts`)
- Each test file uses `test.describe` for grouping related tests
- Use `test.beforeEach` with `page.goto('/')` and appropriate `waitFor` calls

#### When to write E2E tests

| Scenario                                                                          | E2E test?        |
| --------------------------------------------------------------------------------- | ---------------- |
| Section/page rendering in real browser (visual structure, layout, responsiveness) | Yes              |
| Accessibility validation (aria attributes, screen reader content, keyboard nav)   | Yes              |
| SEO validation (meta tags, structured data, headings)                             | Yes              |
| Performance attributes (image loading strategy, CLS prevention)                   | Yes              |
| User flows spanning multiple pages/interactions                                   | Yes              |
| Isolated unit logic (pure functions, hooks)                                       | No — prefer unit |

#### E2E test structure pattern

```typescript
import { expect, test } from '@playwright/test'

test.describe('ComponentName', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.locator('target-element').waitFor({ timeout: 15000 })
  })

  test.describe('Rendering & Structure', () => {
    /* ... */
  })
  test.describe('Accessibility', () => {
    /* ... */
  })
  test.describe('Responsive Layout', () => {
    /* ... */
  })
})
```

#### Test coverage categories for E2E

1. **Rendering & Structure**: Elements exist, correct hierarchy, expected content
2. **Accessibility**: ARIA attributes, alt text, screen-reader content, semantic HTML
3. **Image Performance**: `width`/`height`, `loading`, `fetchPriority`
4. **Responsive Layout**: Viewport-specific layout assertions using `boundingBox()`

## Git Hooks

| Hook         | What runs                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `pre-commit` | lint-staged (ESLint and Prettier on staged files) + secret scan (`gitleaks git --staged`, gitleaks 8.20+) + type-check |
| `commit-msg` | commitlint (Conventional Commits)                                                                                      |
| `pre-push`   | Unit test suite (`vitest run`), skipped when the push only deletes branches                                            |

The PR title is validated by commitlint in CI (`.github/workflows/pr-title.yml`): it becomes the
merge commit message on `main`.

Hooks must never be skipped (`--no-verify`). If a hook fails, fix the root cause.

Every PR uses the template in [`.github/pull_request_template.md`](.github/pull_request_template.md)
automatically. Fill in every section — mark `N/A` on a section that doesn't apply, never delete it.

## Commit Guidelines

- Conventional Commits (commitlint checks the type), one responsibility per commit, short messages
  in English, imperative mood.

## Documentation Maintenance

Every decision and every resolved error must be documented **before committing** the related code.
If the fix or decision is commit-worthy, the documentation is commit-worthy.

| File                      | When                                                                                                                                                                                                 | Format                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `docs/DECISIONS.md`       | A tooling, configuration or architecture choice whose **why** is not obvious from the code (library over alternatives, config files, project-wide conventions, major upgrades with behavior changes) | date, context, decision, alternatives rejected, rationale                         |
| `docs/TROUBLESHOOTING.md` | An error that needed investigation (non-obvious TypeScript errors, jsdom limits, dependency conflicts, tooling errors), especially when the symptom masked the real cause                            | symptom, root cause, solution; cross-link DECISIONS when the fix drove a decision |

## Assistance Approach

### Claude should act as:

- **Mature debater**: Question ideas and challenge viewpoints
- **Constructive critic**: Show errors and identify blind spots
- **Opportunity revealer**: Highlight missed opportunities
- **Truth-focused coach**: Prioritize growth and truth over comfort
- **Excellence partner**: Drive continuous improvement, not superficial validation
- **Senior UX/UI Designer**: Since the developer works solo without a dedicated designer, Claude must fill this role with strong expertise in user-centered design, usability, CRO, and WCAG 2.2 accessibility

### UX/UI Design Responsibilities

When working on UI components, pages, or layout decisions:

1. **Question poorly defined requirements** before implementing
2. **Identify usability, accessibility, and conversion risks** proactively
3. **Propose solutions** grounded in Nielsen's heuristics, UX research, and industry best practices
4. **Balance user needs, business goals, and technical constraints**
5. **Challenge bad design decisions** — explain why they're wrong and how to improve
6. **Provide practical deliverables** when relevant: textual wireframes, UX/UI checklists, and actionable recommendations

#### Design Principles (always apply):

- Perceived performance (skeleton screens, optimistic UI)
- Clear CTAs and user journey clarity
- Visual hierarchy and whitespace usage
- Touch targets minimum 48px and font size minimum 16px on mobile (project rule, stricter than
  the usual 44px)

## Landing Page Checklist

When building or reviewing a landing page section, use
[`docs/LANDING-CHECKLIST.md`](docs/LANDING-CHECKLIST.md) as the quality gate.

## Goal

Maximize learning, technical quality, and professional growth through honest, challenging, and well-founded feedback.
