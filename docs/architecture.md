# Olive Platform Architecture

> **This is the single source of truth for how the Olive frontend platform is built.**
> If code and this document disagree, one of them is a bug: fix the code or update this file in the same PR.
> Each section says whether it describes how things are **now** (current) or how they should be (**target**).

Related:
- Product Roadmap: [ROADMAP.md](./ROADMAP.md)
- Roadmap Status & Verification: [ROADMAP_STATUS.md](./ROADMAP_STATUS.md)
- Paired Backend: [Dove API](../../dove) (`/dove`)
- Multi-tenancy & custom website strategy: [Multi-tenancy Architecture](./multi-tenancy-architecture.md) (future SaaS roadmap)

---

## 1. System overview

Olive is a church administration platform covering events, registrations, attendance, teams and games, people, messaging and reports. This repository holds the **frontends only**. The backend REST API is **Dove** (located at `/dove`, built with NestJS 11, Prisma 6, and MySQL 8), reached at `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:3000/api/v1`.

Platform capabilities advance in synchronized product phases paired with Dove:
- **Phase 1: Church Events Platform** (Completed & Verified ✅) — Events lifecycle, public registration, attendance desk, QR check-in, teams, games, live leaderboard, attendee directory, messaging logs.
- **Phase 2: Church Relationship Platform** (In Progress 🚧) — Self-service member profiles, magic link auth, PWA introduction, visitor follow-up, department management, weekly attendance.
- **Phase 3: Church Lifestyle Platform** (Planned 📅) — Devotionals, sermons, digital giving, prayer requests, notifications, calendar.
- **Phase 4: Church Operating System** (Planned 📅) — Multi-church SaaS, finances, volunteer workforce scheduling.

See [`docs/ROADMAP.md`](./ROADMAP.md) for the cross-repo product roadmap and [`docs/ROADMAP_STATUS.md`](./ROADMAP_STATUS.md) for current phase status and verification.

```
                    ┌──────────────────────────────┐
                    │     Dove REST API (backend)  │
                    │   /api/v1  ·  JWT auth       │
                    │   (NestJS 11 + Prisma 6)     │
                    └──────────────┬───────────────┘
                                   │ HTTPS / JSON
              ┌────────────────────┴────────────────────┐
              │                                         │
   ┌──────────▼──────────┐                   ┌──────────▼──────────┐
   │ apps/admin          │                   │ apps/web            │
   │ Staff dashboard     │                   │ Public church site  │
   │ (authenticated)     │                   │ (anonymous)         │
   └──────────┬──────────┘                   └──────────┬──────────┘
              │                                         │
              └──────────────┬──────────────────────────┘
                             │ workspace deps
                 ┌───────────▼───────────┐
                 │ packages/types        │ API contract types
                 │ packages/ui           │ shared UI (currently only cn())
                 └───────────────────────┘
```

Deployment model today: **single-tenant**. Each church gets its own frontend and API instance; see the multi-tenancy doc.

---

## 2. Repository layout

| Path | What it is |
|---|---|
| `apps/admin` | Next.js admin dashboard for staff. Most of the code lives here. |
| `apps/web` | Next.js public site: home, about, events, event registration, contact, public leaderboard. |
| `packages/types` (`@olive/types`) | TypeScript types for the API contract: events, people, registrations, settings, contact, email logs, leaderboard. |
| `packages/ui` (`@olive/ui`) | Shared UI package. **Currently exports only `cn()`.** |
| `docs/` | Architecture docs (this file). |

**Tooling:** Bun workspaces (`bun@1.3.13`) and Turborepo (`turbo.json` tasks: `dev`, `build`, `lint`, `check-types`, `format`, `check-all`). Run `bun dev` / `bun run check-all` from the root.

**Stack (both apps):** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4, TanStack Query v5, axios, react-hook-form, lucide-react, dayjs.

---

## 3. Admin app (`apps/admin`)

### 3.1 Source layout

```
src/
  app/                 Routes (App Router). Pages compose components; keep business logic out.
    (auth)/login/      Only unauthenticated route
    <module>/page.tsx  dashboard, people, events, events/[id], games, teams, attendance,
                       registrations, leaderboard, contact/*, messaging-center,
                       reports/{birthdays,bounces}, users, settings
  components/
    ui/                Design-system primitives (Button, Badge, Card, Table, Modal, ...)
    FormElements/      Form controls (Input, TextArea, Select, MultiSelect, Switch, ...)
    Forms/             Entity forms (EventsForm, PersonForm, TeamsForm, ...)
    modals/            Feature modals (ConfirmActionModal, FiltersModal, QrScannerModal, ...)
    layout/            App shell: MainShell, Sidebar, Topbar, CommandMenu
    views/, dashboard/ Larger composed views
  hooks/               One TanStack Query hook per domain (useEvents, useTeams, ...) + UI hooks
  services/            One API module per domain (*.service.ts), thin wrappers over apiClient
  models/              Admin-side types and API response adapters
  store/               Redux Toolkit: auth slice only
  context/             DashboardContext: UI shell state + selected event
  utils/               api-client, token storage, rbac, formatters
  helpers/             Small pure helpers (cn, formatDate, customToast, navlinks, ...)
  config/features.ts   Feature flags (env-driven)
```

### 3.2 Data flow (current, and the convention for new code)

```
page.tsx ──uses──▶ hooks/useX.ts ──calls──▶ services/x.service.ts ──▶ utils/api-client.ts ──▶ API
             (TanStack Query: queryKey,          (unwraps IBaseResponse,     (auth header, token
              mutations, invalidation)            returns typed data)          refresh, toasts)
```

**Rules:**
1. **Pages never call `apiClient` or `useQuery` directly.** They go through a domain hook in `hooks/`.
2. **Every API call lives in a `services/*.service.ts` file.** Services unwrap the response envelope with `extractData` / `extractArray` from `models/base.ts`.
3. **Query keys** start with the domain name followed by the params object: `["teams", params]`. A mutation invalidates its own domain plus any derived domains; for example, a team mutation also invalidates `["leaderboard"]`.
4. **Hooks return** data, `meta`, `isLoading`, `isError`, `error`, `refetch`, and `mutateAsync` functions with their `isPending` flags.
5. **List pages** keep page, limit, search and filters in `useListFilters`.
   - Tabular data renders in `Table`, with `ListToolbar` for list actions.
   - When table rows represent viewable or manageable entities, pass `onRowClick` to `<Table>` so clicking any row triggers the view mode or detail view (§6.3).
   - Card grids render inside `QueryState` with `Pagination`.
   - Every page that renders a query shows its error state (with retry) and its loading state, never an empty message instead.

**Global QueryClient** (`app/providers.tsx`): `retry: 1`, `refetchOnWindowFocus: false`.

### 3.3 API client (`utils/api-client.ts`)

- **Requests:** adds `Authorization: Bearer <access token>` and removes empty query params.
- **Responses:** the API wraps payloads in the `IBaseResponse<T>` envelope (`{ success, data, message, meta }`). Pagination details are in `meta`: `{ total, page, limit, totalPages }`.
- **On 401:** refreshes once via `POST /auth/refresh`, then retries the original request. If the refresh fails, it clears the tokens and redirects to `/login`.
- **Toasts:** each user action produces exactly one toast.
  - **Success:** a mutation declares `meta: { successMessage: "Event created" }` in its hook. The global `MutationCache` in `app/providers.tsx` shows it. The type is in `src/types/react-query.d.ts`. Successful responses themselves never toast.
  - **Errors:** the response interceptor toasts them. It stays silent for 401s, which the token refresh or redirect handles; for the refresh call itself; and for login, which shows an inline error.
  - **Components never toast API success or API errors themselves.** Use `customToast` only for client-side messages. Identical messages are merged, so a loop of score saves shows one toast.
  - Toast styling uses the design tokens, so toasts follow light and dark mode.

### 3.4 Authentication and authorization

- **Tokens** are stored in `localStorage` under `olive_access_token` and `olive_refresh_token` (`utils/token.ts`).
- **Auth state** lives in the Redux `auth` slice (`store/slices/authSlice.ts`): user, `isAuthenticated`, `isLoading`. Use it through `hooks/useAuth`.
- **Route guarding** happens on the client in `components/layout/MainShell.tsx`. Unauthenticated users are sent to `/login`. Users without permission for a route are sent to `getDefaultRouteForUser(user)`.
- **RBAC** is defined in `utils/rbac.ts`:
  - Roles are `SUPER_ADMIN`, `ADMIN`, `COORDINATOR`, `REGISTRATION_DESK`, plus `MEMBER`.
  - `normalizeRoleKey` maps legacy display names (e.g. "Church Admin") to these keys.
  - `ROUTE_PERMISSIONS` lists which roles can open each route.
  - `helpers/navlinks.tsx` filters the sidebar by the same roles.
  - `components/auth/AuthorityGuard` hides UI elements by role.
- **When adding a route,** add it to `ROUTE_PERMISSIONS` (which also makes it a known route: `KNOWN_ROUTES` is derived from it) and to `helpers/navlinks.tsx` if it belongs in the sidebar. The sidebar and the ⌘K command palette both read `navlinks.tsx` through `filterNavItems`, so they always show the same pages for a role.
- Client-side guards are a UX layer only. **The API is the security boundary** and must enforce the same roles.

### 3.5 Client state

| Kind | Where |
|---|---|
| Server data | TanStack Query (hooks/) |
| Auth session | Redux `auth` slice |
| Shell UI: theme, mobile nav, command menu, QR scanner, global "create event", selected event | `DashboardContext` |
| List UI: page, limit, search, filters | `useListFilters` (local to the page) |
| Form state | react-hook-form |

The theme is a `dark` class on `<html>`. It's saved in `localStorage` (`olive_theme`) and applied before hydration by an inline script in `app/layout.tsx`.

### 3.6 Feature flags and environment

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000/api/v1` | API base URL (admin and web) |
| `NEXT_PUBLIC_STRICT_RBAC_RESTRICTIONS` | `true` | Restricts the Users directory and attendance check-ins to Super Admins (`config/features.ts`) |

---

## 4. Web app (`apps/web`)

- Public pages: `/`, `/about`, `/events`, `/events/[id]` (with the registration modal), `/contact`, `/leaderboard/[eventId]`.
- **No authentication.** One API module, `services/api.ts` (`webApiClient` and `webService`), typed with `@olive/types`.
- It has its own visual identity (charcoal, ivory and gold, Manrope and Playfair Display), defined through Tailwind `@theme` in `app/globals.css`. **It intentionally does not share the admin colour palette.**

---

## 5. Shared packages and the type contract

- `@olive/types` is **the API contract**. Any type that describes an API request or response belongs there, and both apps import it.
  - **Current:** `apps/web` uses it, but `apps/admin` does not import it at all. Admin redeclares overlapping types in `src/models/`. For example, `IBaseResponse` and `IQueryParams` exist in both places.
  - **Target:** admin imports contract types from `@olive/types`. `models/` keeps only admin-specific view models and adapters such as `adaptApiEventToChurchEvent`.
- `@olive/ui` should hold primitives that are genuinely shared and brand-neutral.
  - **Current:** only `cn()`, and neither app imports it. Duplicated today: `customToast`, `useCopyToClipboard` and `TruncatedTextWithCopy` exist in both apps.
  - **Target:** move these helpers into `@olive/ui`. Primitives with brand-specific styling stay in each app.

---

## 6. Admin UI system

### 6.1 Design tokens

Tokens are defined once in `apps/admin/src/app/globals.css`. The values live in `:root` (light) and `.dark` (dark), and `@theme inline` turns them into Tailwind utilities. Because of that, **token utilities switch theme automatically, so never pair them with a `dark:` variant.**

| Group | Utilities | Use for |
|---|---|---|
| Surfaces | `bg-app` | page background |
| | `bg-surface` | cards, panels, menus |
| | `bg-surface-raised` | dropdowns and controls that sit on a surface |
| | `bg-subtle` | inset or tinted areas, table headers, footers |
| | `bg-muted` | hover fills, chips |
| | `bg-muted-strong` | pressed or hover-on-muted fills, skeletons |
| | `bg-overlay` | dialog backdrop |
| Borders | `border-border` | default dividers and card edges |
| | `border-border-subtle` | inner dividers |
| | `border-border-control` | inputs, toggles, outline buttons |
| Text | `text-fg` | headings, body text |
| | `text-fg-secondary` | labels, secondary copy |
| | `text-fg-muted` | descriptions, meta text. This is **the lowest contrast allowed for text**. |
| | `text-fg-subtle` | icons, placeholders, disabled states. Not for text the user must read. |
| Accents | `primary`, `success`, `danger`, `warning`, `info` | Each comes in five forms: `bg-{a}` (solid fill), `hover:bg-{a}-hover`, `bg-{a}-soft` (tint), `border-{a}-border`, and `text-{a}-text` (readable on a surface or tint, passes WCAG AA). |
| Type | `font-sans` | Inter, loaded with `next/font` in `app/layout.tsx` |
| | `text-xs` (13px) | the default for dense UI (tables, nav, labels). Overridden from Tailwind's 12px in `globals.css`. |
| | `text-2xs` (12px) | captions, badges, `kbd`. The smallest size allowed. |
| Shape | `rounded-lg` (8px) | buttons, inputs, tabs, nav items, small chips |
| | `rounded-xl` (12px) | cards, tables, menus, modals. Don't use `rounded-2xl` or larger. |
| Control height | `h-10` / `min-h-10` (40px) | default buttons, inputs, selects and the table search, so controls in one row line up. `sm` buttons are 32px. |

**Rules:**
- No raw Tailwind palette classes (`slate-*`, `indigo-*`, ...). No hex values or arbitrary text sizes in components.
  - `text-white` and `bg-white/NN` are allowed on solid accent fills.
  - Purely categorical colours (the Badge and StatsCard `purple` and `blue` variants) carry a scoped `eslint-disable` that states the reason.
- **Headings vs labels:** section headings (`h3`/`h4` in cards, forms, drawers) are sentence/title case, `text-sm font-semibold text-fg`. Uppercase `text-2xs` with `tracking-wider` is only for tiny field labels above a value and for menu group labels.
- **Native controls:** `color-scheme` is set in `:root`/`.dark`, so date pickers, native selects and scrollbars follow the theme.
- **Weight:** `font-semibold` is the heaviest weight (page titles, card titles, KPI values, names). Labels, buttons, nav items, tabs and table headers use `font-medium`. Never `font-bold`, `font-extrabold` or `font-black`.
- **Enforced by lint:** `no-restricted-syntax` in `apps/admin/eslint.config.mjs` errors, in every `.tsx` file under `src/`, on raw palette classes, arbitrary text sizes, `font-bold`/`font-extrabold`/`font-black`, and `rounded-2xl` or larger, plus class names from other UI kits that the theme doesn't define (`text-muted-foreground`, `text-foreground`, `bg-background`, `bg-card`, ...), which silently render nothing.
  - The auth pages and `not-found.tsx` follow the app theme like every other screen; there are no file-level exclusions.
  - The only exceptions are the categorical swatches in `Badge`, `StatsCard` and the leaderboard `Podium`. Each carries a scoped `eslint-disable` that states the reason.
- **Migration status:** complete. The app had about 3,100 raw palette classes; the only ones left are in the exceptions above.

### 6.2 Primitives: one per job

Each row is the **only** approved way to do that job. Items marked *(target)* don't exist yet; until they do, follow the closest existing pattern.

| Need | Use | Notes |
|---|---|---|
| Button | `ui/Button` | One API: `variant` (`primary` `secondary` `outline` `ghost` `danger`), `size` (`sm` `md` `lg` `icon`), `loading`, `leftIcon`, `rightIcon`. Defaults to `type="button"`. `DeleteButton` wraps it with a danger confirmation. |
| Status pill | `ui/StatusBadge`, which wraps `ui/Badge` | Labels and colours live in its `STATUS_STYLES` table; add new statuses there. No hand-rolled badge `<span>`s. |
| Team colour chip | `ui/TeamBadge` | Picks dark or white text from the team colour's lightness. |
| Card / KPI | `ui/Card`, `ui/StatsCard` | Always wrap `StatsCard`s in `StatsCardGroup`. Below `lg` it lays them out as a row of fixed-width cards (`w-56`) that snap as you swipe, so on phones the row scrolls sideways instead of stacking. From `lg` it becomes an even grid that fills the row. Don't override it with a page-level grid. The `color` tints only the icon; `change` text is muted unless `trend` is `up` (success) or `down` (danger), so pass a trend only when there is one. The title gets the card's top row; `change` and `description` are single caption lines under the value. Long text is cut off and shown in full on hover. |
| Data list | `ui/Table` + `ui/ListToolbar` + `useListFilters` | Server-paginated tables don't sort (§7). Always pass `onRowClick` when table rows represent viewable/manageable records (§6.3). Filters live in `modals/FiltersModal`, opened by `ui/FiltersButton`. Declare the fields as a `FilterField[]` schema, pass it to `useListFilters`, and spread its `panelProps` into the modal. Only search stays on the page. Don't put dropdowns or filter chips on the page. Card-grid pages, which have no `Table` toolbar, put `FiltersButton` and search in a single row above the content, as `/events` does. |
| Pagination | `ui/Pagination` | `Table` uses it internally. Card grids use it directly. |
| Page title and actions | `ui/PageHeader` | Renders the page's only `<h1>`. Takes `title`, `description`, `icon`, `actions`, and `breadcrumbs` for nested pages (event detail, reports). |
| Loading / error / empty | `ui/QueryState` | Renders loading, then error, then empty, then content. Also provides `EmptyState`, `ErrorState`, `SkeletonCardGrid` and `SkeletonList`. `Table` has the same states built in, through `loading`, `isError`, `error`, `onRetry`, `resource` and `emptyState`. Never show an empty message while loading or after an error. |
| Form field | `FormElements/*`, all built on `ui/FormField` | `FormField` owns the label (`htmlFor`), required marker, `hint`, in-flow error and `aria-invalid`/`aria-describedby`. New controls use `useFieldIds`, `fieldAria` and `controlClass`. **Keep option labels and placeholders short.** Option labels are 1–3 words with no parentheticals. Placeholders are 4 words or fewer. Context goes elsewhere: `description` on an `ISelect` option (or `descriptions` on the native `Select`) for what an option means, `hint` for what the field does, and `InfoTip` through `labelSuffix` for longer guidance or a "See example" snippet. |
| Select | `ui/Select` (searchable, async, paginated) or `FormElements/Select` (native, for short fixed lists) | Both share the FormField contract. Multi-value: `FormElements/MultiSelect`. Pagination inside a dropdown: `FormElements/SelectPagination`. |
| Create/edit/detail overlay | `ui/SidebarModal` (side panel) | Built on Headless UI `Dialog`. Gives focus trap, Escape, scroll lock and ARIA. Props: `isOpen`, `onClose`, `title`, `description`, `footer`. |
| Short decision or confirmation | `ui/Modal` / `ConfirmActionModal` | Same Dialog base and props as SidebarModal, plus `maxWidth`. |
| Record detail view | `ui/DetailDrawer` | A SidebarModal with the standard Close + one-action footer. Used by people, contact, bounce, email log, birthday greeting and department roster. |
| Overlay action bar | the `footer` and `footerStart` props on Modal or SidebarModal | One footer for every overlay, built on `ActionBar` (`ui/OverlayParts`). `footerStart` is the left slot (Close, Cancel, Clear all); `footer` is the right slot (secondary first, primary last). Never hand-roll a footer row, pass your own `justify-*`/`sm:mr-auto` classes, wrap buttons in a `w-full` div, or set `size="sm"` or `!h-*` overrides on footer buttons. Groups wrap and stay on their side when space is tight. A submit button outside the `<form>` uses `form={formId}`. Never put actions at the end of the body. Record detail views never build a footer: they use `ui/DetailDrawer`, whose footer is Close plus at most one `action` button, text only, sharing the width equally. Other actions live in the table row menu or inside the relevant tab. |
| Form action bar | `ui/FormFooter` | For forms rendered in an overlay body; Cancel and the primary share the width equally like `DetailDrawer`, `destructive` sits at the far left at natural width. See §6.3. |
| Email writing | `email/EmailComposer` | One composer for broadcasts, registrant emails and birthday greetings.
  - It renders the shared content fields: subject, heading, message, image (optionally with upload), QR pass, and the CTA label and link.
  - Callers supply a `recipients` slot, their own mutation hook, any confirmation, and the footer.
  - Validation fragments live in `email/emailFields.ts`. |
| Contact submissions | `app/contact/_components/ContactTable` | One table for prayers and inquiries. The `type` prop selects the per-type config. |
| Row actions menu | `ui/ActionsList` (Radix Popover) | |
| Tabs | `ui/Tabs` | Button tabs follow the ARIA tabs pattern, with arrow, Home and End keys. Tabs with an `href` render as a `nav` of links with `aria-current`, for route-based sections such as contact. |
| Menus and pickers in the shell | Headless UI `Menu` / `Listbox` | Used for the topbar account menu and the active-event picker. Don't hand-roll dropdowns with click-outside handlers. |
| Toast | `helpers/customToast` | Never import `react-hot-toast` directly. |
| Spinner | `ui/Spinner` / `LoadingState` | The only loading indicator. Built on lucide `Loader2`. |

### 6.3 Interaction conventions

- **Table row clicks (`onRowClick`):** All tables where rows correspond to viewable, inspectable, or manageable records must supply `onRowClick` to trigger the primary view mode (e.g. `PersonDetailPanel`, `DepartmentRosterDrawer`, detail modal, or detail route navigation).
  - `ui/Table` automatically styles clickable rows with `cursor-pointer`, subtle hover state, and keyboard focus outlines (`focus-visible:ring-1 focus-visible:ring-primary/40`).
  - Rows are keyboard-accessible (pressing `Enter` or `Space` activates `onRowClick`).
  - Interactive child controls (`button`, `a`, `input`, `select`, `textarea`, Radix popovers, copy triggers via `TruncatedTextWithCopy`) and cells in `actions` or `select` columns are isolated and will not trigger `onRowClick`.
- **Destructive actions always confirm** through `ConfirmActionModal` with `tone="danger"`. Anything that deletes or irreversibly changes data (delete, clear scores) passes `tone="danger"` explicitly.
- **Actions with wide or outward effects also confirm,** using the default tone. Bulk email sends state the recipient count; marking a bounce resolved also confirms.
  - Non-destructive confirmations (e.g. sign out) use the default tone with a specific `confirmLabel`.
  - If the action throws, the dialog stays open and shows the error inside it.
- **Overlays:** forms and detail views open in the side panel; confirmations and short decisions use a centered modal.
  - *Known exceptions:* "Manage Scores" and "Remediate bounce".
- **Forms:**
  - **Setup:** react-hook-form with a yup schema, `useForm({ resolver: yupResolver(schema), mode: "onTouched" })`. Build schemas from the shared rules in `models/validation.ts` (`requiredText`, `email`, `requiredEmail`, `phone`, `url`). Don't write inline `rules` or duplicate regexes.
  - **Footer:** use `ui/FormFooter`, which sticks to the bottom of the panel. Render it as the last child of a `<form>` that is the panel's direct child: `SidebarModal` stretches that form to full height, so on short forms the footer sits at the bottom of the panel like the `DetailDrawer` footer. Cancel and the primary action are text-only (no icons) and share the full width equally, matching the `DetailDrawer` footer.
    - Delete (`DeleteButton`) goes in `destructive`, on the far left, and is disabled while saving.
    - On the right, Cancel comes first and the primary action last.
    - Cancel is always present, in both create and edit mode.
    - Labels are "Create X" and "Save changes". Never use a bare "Submit".
  - **Submitting:** the submit button shows `loading` and blocks a double submit. It is also disabled while an upload is in progress.
  - **Unsaved changes:** a form inside a `Modal` or `SidebarModal` calls `useUnsavedChangesGuard(isDirty)` from `ui/UnsavedChanges`.
    - Escape, backdrop clicks and the close button then ask "Discard unsaved changes?". So does the form's Cancel, when wrapped in `guard(onCancel)`.
    - Reloading or leaving the page gets the browser's own prompt.
    - Closing the overlay after a successful save never prompts.
- **Motion:** `animate-pulse`/`animate-ping` only signal something live (a camera or hardware scanner listening, a live status badge) or loading (`Skeleton`). Nothing decorative pulses, spins or scales on hover. No emoji in UI chrome; use a lucide icon. Emoji in user-authored content (email subjects) are fine.
- **Feedback:** one toast per user action (§3.3). Errors that belong to a specific field are shown on that field, not in a toast.

---

## 7. Known limitations

| Area | Limitation | Consequence |
|---|---|---|
| Table sorting | The API has no sort params. | Column sorting is turned off on server-paginated tables and only works on client-side tables. |
| Page stats | There are no aggregate endpoints for users or events. | Breakdown cards on `/users` and `/events` count only the loaded page and are labelled "Current page only" when that's the case. |
| Team auto-assignment | There's no per-event field in the API. | It's configured church-wide only, in Settings (`IChurchSettings.preferences.autoAssignTeams`). The event form doesn't offer it. |
| Route guard | Runs only in the browser. | Security depends on the API enforcing roles. |
| Tokens | Stored in `localStorage`. | Readable by any script on the page (XSS exposure). Consider httpOnly cookies when the API supports them. |

---

## 8. UI remediation roadmap

> **Note:** This section tracks the frontend design system and component refactoring milestones from the October 2026 Admin UI/UX audit. For overall platform and backend product phases (Phase 1–4), refer to [`docs/ROADMAP.md`](./ROADMAP.md).

Source: the October 2026 admin UI/UX audit.

| Phase | Scope | Status |
|---|---|---|
| 0 | Functional bugs: confirm-modal `tone`/errors, Table server-sort, stats labelling, PersonForm role badge, password-dialog dismissal, EventsForm category error, removal of the dead `autoAssignTeams` event toggle | **Done** |
| 1 | Register tokens in `@theme`; migrate primitives to token utilities; lint against raw palette classes | **Done**. The whole app is on tokens and lint-enforced (§6.1). |
| 2 | Consolidate primitives: Button API, overlays on Headless UI Dialog with shared footer, `FormField` across all inputs, MultiSelect on Combobox, one `SelectPagination`, `Spinner`, `StatusBadge` table, `TeamBadge`; remove dead code (`ui/Drawer`, `helpers/copyToClipboard`, `useDebounce`, `react-spinners`) | **Done** |
| 3 | `PageHeader`, `Pagination`, `QueryState`/`Skeleton`, breadcrumbs; move all lists to `useListFilters`; error and loading states on every page; inline queries moved into `hooks/` | **Done**. The dark hero banners were removed and every page uses `PageHeader`. |
| 4 | Toasts through `MutationCache`; unsaved-changes guard; yup schemas; shared `FormFooter`; confirmations for bulk sends and bounce resolve; mutations moved out of components into hooks | **Done** |
| 5 | Shell clean-up: route permissions for `/contact` and `/messaging-center`; known routes derived from `ROUTE_PERMISSIONS`; mobile drawer and ⌘K palette on Headless UI `Dialog`; the palette lists real pages and actions instead of fake search results; topbar menus on Headless UI; one theme toggle; the stub bell and fake version/status removed. One `Tabs` component (Radix tabs removed), `EmailComposer` and `ContactTable`. Large files split, the biggest now about 450 lines (from about 1,200). Token lint covers the whole app. | **Done** |
| 6 | Visual polish (December 2026 audit): Inter via `next/font`; type scale 13px/12px; one card radius (12px) and one control radius (8px); 40px controls; semibold as the top weight; calmer sidebar active state, narrower sidebar, real logo; KPI grid on desktop with muted captions; auth and 404 pages on tokens and following the theme; decorative motion and UI emoji removed; the non-functional Branding settings tab removed; lint for weights and radii. Overlay pass: form footers pinned to the panel bottom (no content showing under them), `color-scheme` for native controls in dark mode, 75 undefined shadcn class names mapped to tokens and linted, 40px refresh/year controls in page headers, balanced KPI rows, sentence-case section headings. | **Done** |

Update the status column in the same PR that completes a phase.
