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
│   ├── complaints/        # Complaints file on the panel home: one folder tab per status group, the filters (place and assignee, in the address), the open folder's list (GET /api/complaints), and a case's drawer (/dashboard/reclamacoes/:complaintId) with Resumo and Conversa tabs (messages and attachments), and Tratar on a case in progress, for the team and the manager (who has it: take or pass it on; publish or reject while open; move a published case on)
│   │   ├── components/    # ComplaintFile (tabs + panel; gets the viewer and counts as props), ComplaintFilters (state → city → assignee; behind a toggle on the phone), StatusTabs (folder tabs, scroll to the open one), ComplaintList, ComplaintItem, ComplaintStatusBadge, TeamSummary / ManagerSummary (drawer), DetailList, ComplaintConversation (thread + reply, keeps the draft), ConversationThread, ConversationAttachment (opens a file on the click: image, audio, video in the bubble, document download), ConversationReply (24h WhatsApp window), ComplaintTreatment (Tratar tab), ComplaintAssignee (who has the case, take it), ComplaintModeration (publish and reject, then where the case went), ComplaintStatusChange (move a published case on; owns the mutation), ActionOutcome (what an action did, takes the focus); forms/ (ReassignForm, controlled select; StatusChangeForm, StatusTargetField: radios for the moves the API takes; PublishForm, CaseChoiceFields: city, classification and place from the admin's lists; RejectForm, asks first)
│   │   ├── data/          # complaintsContent, moderationContent (texts and API limits), assignmentContent, statusChangeContent (texts, limits, the board's standard texts), statusGroups (which statuses each folder holds; the manager's folders; ONGOING_STATUSES; NEXT_STATUSES, the backend's transitions), complaintRoutes
│   │   ├── hooks/         # useComplaints (cursor pages per folder), useComplaint (one case), useStatusTab (?situacao= in the address), useComplaintFilters (?estado=&cidade=&responsavel=, options per role) and useComplaintListFilter (the same filter for the folder counts), useMarkAsRead (POST /read with seenUntil once the news is on screen), useSendMessage, useSendInvite, useOpenAttachment (a fresh link on each click), useInviteFlow (invite + outcome), useFocusRescue (focus to the reply area when a reload removes the pressed control), useServedCities (public route), useModeration (approve, reject), useAssignment (claim, reassign), useReassignForm, usePublishForm (city from the informed one, texts start empty), useStatusChange, useStatusChangeForm (re-checks the choice, asks before "Resolvida")
│   │   ├── schemas/       # moderationSchemas (publish, reject), statusChangeSchema
│   │   ├── pages/         # ComplaintDrawerPage (lazy chunk, child route of the panel home)
│   │   ├── services/      # /api/complaints, /api/complaints/:id, /api/complaints/read, /api/complaints/messages, /api/complaints/invite, /api/complaints/attachments/access, /api/complaints/{approve,reject,claim,reassign,start-progress,mark-unresolved,resolve}, /api/public/service-areas
│   │   ├── utils/         # complaintFilters (valid values, filter → API query), describeComplaint (title, place, assignee), formatReceivedAt (Brasília time), formatPhone, conversationOf (WhatsApp entries, the complaint first), sendErrorMessage, inviteErrorMessage, attachmentLink (https only, error text), cityKey (state/city select value, served city of the informed one), moderationErrorMessage, vanishedChoices, caseCity (curated city, else the informed one), assignmentErrorMessage, statusChangeErrorMessage (a name in the public message goes to the field)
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

- **Portuguese**: Only for user-facing text (UI labels, messages, content)
- **English**: Everything else (code, variables, functions, comments, commits, documentation)

### Code Conventions

- **Files**: PascalCase for components (`Button.tsx`), camelCase for utilities (`cn.ts`)
- **Components**: PascalCase (`ErrorBoundary`, `JsonLdScript`)
- **Functions/Variables**: camelCase (`reportWebVitals`, `companyInfo`)
- **Types/Interfaces**: PascalCase (`AccessibilityProps`)
- **Constants**: SCREAMING_SNAKE_CASE for true constants, camelCase for config objects
- **Test files**: `__tests__/ComponentName.test.tsx` pattern

## Code Development Principles

### Always follow:

- **Clean Code**: Readable, maintainable code
- **Semantic HTML**: Appropriate use of HTML elements for meaning and structure
- **SOLID**: Object-oriented design principles
  - Single Responsibility Principle
  - Open/Closed Principle
  - Liskov Substitution Principle
  - Interface Segregation Principle
  - Dependency Inversion Principle
- **Code Smells**: Identify and avoid anti-patterns and design problems
- **SEO**: Search engine optimization
- **Accessibility**: WCAG compliance and a11y best practices

## Testing Strategy

### Unit Tests (Vitest)

- **Required**: All custom hooks
- **Required**: Critical business logic and utilities
- **Required**: Complex component logic
- Location: `__tests__/` folder alongside components
- File naming: `ComponentName.test.tsx` or `utilityName.test.ts`
- Use `@testing-library/react` for component rendering
- Test behavior, not implementation details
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

## Commit Guidelines

1. **Separate files by responsibility**: Each commit should contain related and cohesive changes
2. **Use semantic commits**: Follow Conventional Commits pattern
   - `feat:` New feature
   - `fix:` Bug fix
   - `refactor:` Code refactoring
   - `style:` Formatting, spacing (no logic changes)
   - `test:` Adding or modifying tests
   - `docs:` Documentation
   - `chore:` Maintenance tasks
   - `perf:` Performance improvements
3. **Short messages in English**: Concise, clear messages in imperative mood

## Documentation Maintenance

Every decision and every resolved error must be documented **before committing** the related code. This keeps context alive across conversations and avoids re-deriving the same reasoning later.

### When to update `docs/DECISIONS.md`

Document any tooling, configuration, or architecture decision where the **why** is not obvious from the code itself:

- Choosing one tool, library, or approach over alternatives
- Changing a configuration file (tsconfig, ESLint, Vite, Husky, etc.)
- Defining a project-wide convention or structural rule
- Upgrading a major dependency with behavioral changes

Format: date, context, decision, alternatives rejected, rationale.

### When to update `docs/TROUBLESHOOTING.md`

Document any error or conflict that required investigation to solve:

- TypeScript compiler errors that required non-obvious fixes
- Test failures caused by jsdom limitations or environment differences
- Dependency conflicts or version incompatibilities
- Build or tooling errors with a non-obvious root cause
- Any bug where the symptom masked the real cause

Format: symptom, root cause, solution. Cross-link to DECISIONS.md if the fix also drove an architectural decision.

### Rule

If the fix or decision is commit-worthy, the documentation is commit-worthy. They go together.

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

- Mobile-first approach
- Accessibility: contrast, focus indicators, keyboard navigation, screen readers (WCAG 2.2)
- SEO and semantic HTML
- Perceived performance (skeleton screens, optimistic UI)
- Clear CTAs and user journey clarity
- Visual hierarchy and whitespace usage
- Touch targets minimum 48px, font size minimum 16px on mobile

### In all responses, provide:

1. **Clear and direct answer** to the request
2. **Step-by-step explanation** of how the solution was reached
3. **Alternative perspectives or solutions** not previously considered
4. **Practical summary or action plan** for immediate application
5. **Reliable sources** only when:
   - Introducing new architectural concepts or patterns
   - Making claims about performance, security, or best practices
   - Presenting specific technologies, libraries, or APIs
   - External validation adds real value to the context

## Landing Page Checklist

Reference checklist for auditing and building landing page sections. Use this as a quality gate when creating or reviewing landing page components.

> Sources: [Flow Ninja (2025)](https://www.flow.ninja/blog/landing-page-checklist), [Prismic (2026)](https://prismic.io/blog/landing-page-optimization-best-practices), [Leadfeeder (2026)](https://www.leadfeeder.com/blog/landing-pages-convert/)

### Page Structure

| Section        | Required Elements                                                                            |
| -------------- | -------------------------------------------------------------------------------------------- |
| Hero           | Compelling headline (5-8 words), benefit-oriented subheading, high-quality visual, clear CTA |
| Problem        | Target audience pain points, problem description, emotional connection                       |
| Solution       | Product/service introduction, key benefits, unique selling propositions (USPs)               |
| Social Proof   | Testimonials, reviews, brand logos, data & statistics                                        |
| Pre-footer CTA | Strong visible CTA button, benefit-oriented copy, sense of urgency                           |
| FAQ            | Common questions, concise answers, organized format (accordion)                              |
| Footer         | Contact info, copyright, legal links, social media links                                     |

### Copy & Content

- Clear value proposition in headline (5-8 words max)
- Benefits over features
- Action-oriented language with strong verbs
- Concise and skimmable (use headings H1-H3, bullet points)
- Eliminate fluff and jargon
- Ad copy must match landing page copy (message match)
- AIDA framework: Attention, Interest, Desire, Action

### CTA Optimization

- Strong action verbs with benefit-oriented framing
- Visually distinct (high-contrast colors)
- Above the fold placement
- Multiple CTAs allowed (same destination)
- Mobile-friendly sizing (min 48px touch target)
- Optional: urgency tactics, scarcity, guarantees, social proof near CTA

### UX & Usability

- Cohesive visual style with clear visual hierarchy
- Effective use of whitespace
- Limited navigation options (focus on primary goal)
- Minimize form fields (labels above fields, inline validation)
- Mobile-responsive design
- Error handling with helpful messages
- F-pattern or Z-pattern layout
- Max 3 main colors in palette

### Accessibility (WCAG 2.2)

- Focus indicators on all interactive elements
- Logical tab order
- Skip links
- Semantic HTML
- Alt text for all images
- ARIA attributes where needed
- Color contrast per WCAG guidelines
- Minimum readable font size (16px mobile)
- User font adjustment support

### Technical SEO

- Page load under 3 seconds (ideal: under 2 seconds)
- Core Web Vitals: LCP < 2.5s, CLS < 0.1, INP < 200ms
- Images optimized (WebP, lazy loading, width/height attributes)
- Minified CSS/JS
- Clear and descriptive URLs
- Title tag under 60 characters with keywords
- Meta description ~160 characters with keywords
- Structured data (JSON-LD) for rich snippets
- Sitemap and robots.txt configured
- Internal linking with contextual anchor text

### Common Mistakes to Avoid

- Extensive navigation menus on landing pages
- Unnecessary outbound links (leaking traffic)
- Text walls without visual breaks
- Information overload
- Missing section transitions
- CTAs without clear benefit
- Ignoring mobile experience

## Goal

Maximize learning, technical quality, and professional growth through honest, challenging, and well-founded feedback.
