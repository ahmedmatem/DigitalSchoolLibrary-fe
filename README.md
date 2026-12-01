# Digital School Library — frontend

Angular 22 standalone client for the Digital School Library. It provides the
public/student catalog, saved resources, teacher resource management and admin
moderation/user management. The UI is Bulgarian. The separate
[backend repository](https://github.com/ahmedmatem/DigitalSchoolLibrary) supplies
the ASP.NET Core Identity API, SQL database, Resend and R2 integration.

## Stack and structure

The client uses standalone/lazy-loaded routes, signals, Reactive Forms, SCSS
semantic design tokens, Vitest/jsdom and cookie-based authentication.

| Path | Responsibility |
| --- | --- |
| src/app/core | API/config, authentication, guards, data-access services and error messages |
| src/app/features | Auth, catalog/student, teacher and admin pages |
| src/app/layout | App shell, header, mobile navigation and page container |
| src/app/shared | Reusable UI components and existing-panel focus behavior |
| src/environments | Public build-time API URLs |
| src/styles | --sl-* semantic tokens, reset, typography, utilities and theme hooks |

Do not add parallel guards, API/config systems, error handlers or CSS palettes.
Keep the existing --sl-* variables. Dark-theme hooks are present; a complete
dark palette is not implemented or verified.

## Prerequisites and branch workflow

- Node 24 LTS, at least 24.15.0. The installed Angular engine range also permits
  sufficiently recent Node 22/26, but Node 24 is the documented development path.
- npm 11 (`package.json` declares npm@11.3.0); check `node --version` and
  `npm --version`. Use the committed package-lock.json.
- A configured/running backend for real login and data. Trust its local HTTPS
  certificate on your machine. Backend credentials belong only in its User
  Secrets/hosting secret store, never in this client.

Work in ai, inspect git status and use `git pull --ff-only origin ai` before
changes. Preserve unrelated edits, verify before committing and push ai only
with approval. Integrate through PRs ai → dev → master. Do not directly change
stable branches as part of AI work or combine backend/frontend edits into one
repository commit.

## Install and run locally

From this repository's root:

```sh
npm ci --legacy-peer-deps
npm start
```

Open `http://localhost:4200/`. The development server uses the development API
URL `https://localhost:7028/api`. Start/configure the backend separately using
its README and HTTPS launch profile. The Angular CLI is local to the project;
`npm start` does not require a globally installed ng command.

The explicit compatibility flag is currently necessary: ngx-toastr 20.0.5
advertises Angular 21 peers, while this project uses Angular 22. A normal npm ci
reports ERESOLVE. This flag reproduces the existing lockfile; it does not fix the
peer incompatibility or guarantee library compatibility. Keep it explicit, do
not hide it in global npm configuration, and do not delete/regenerate the
lockfile or perform unrelated major upgrades as a workaround. Resolving the
library peer support remains a dependency follow-up.

## API configuration and build environments

All services continue to use `src/app/core/config/api.config.ts`; it reads the
standard Angular build environment rather than a second runtime config system.

| Build | API base URL | Configuration |
| --- | --- | --- |
| npm start / development | https://localhost:7028/api | src/environments/environment.development.ts |
| npm run build / production | https://api.pmgrz.com/api | src/environments/environment.ts |

angular.json replaces the environment file for development. To use a different
local backend port, adjust the development apiBaseUrl. For an existing
separate-host production setup, set the production apiBaseUrl to the backend's
HTTPS URL ending in /api before building. Changing a shell environment variable
after build will not rewrite these bundled URLs.

The production frontend at https://obib.pmgrz.com is hosted on Cloudflare Pages;
its API requests go directly to https://api.pmgrz.com/api on Railway. For example,
login must POST to https://api.pmgrz.com/api/auth/login, not the Pages /api path
(which returns 405 for POST). Configure SPA fallback for frontend deep links.
Set backend Cors:AllowedOrigins and Email:FrontendBaseUrl to
https://obib.pmgrz.com. The API auth interceptor retains withCredentials=true;
the two HTTPS subdomains share the same site while requiring explicit CORS.
CORS settings belong in the backend, not a browser secret file.

After changing the production environment file, rebuild and manually deploy the
updated frontend to Pages. For Git-connected Pages builds, first merge the commit
through the normal branch workflow into the configured production branch (master).
Use npm ci --legacy-peer-deps (or the Cloudflare build
variable NPM_CONFIG_LEGACY_PEER_DEPS=true for automatic dependency installation),
build command npm run build, and output directory dist/school-library-client/browser.
A Cloudflare environment variable alone does not replace the compiled API URL.

Browser configuration is public: never put SQL strings, R2 credentials, Resend
tokens or passwords in either environment file, assets or source control.
Requests use the existing withCredentials interceptor. Preserve HTTPS and
credentialed CORS; unrelated-site hosting may be affected by browser third-party
cookie blocking. Do not replace the cookie flow with localStorage tokens.

## Roles and main flows

| Role/area | Routes and behavior |
| --- | --- |
| Public/Auth | /, /resources/:id, /login, /register, /forgot-password, /reset-password |
| Student | /for-me and /my-library; registration creates a Student account |
| Teacher | /teacher, /teacher/resources/new, /teacher/resources/:id and /edit |
| Admin | /admin/moderation, /admin/moderation/:id, /admin/users, /admin/users/:id and /edit |
| Mandatory password change | /change-password while the current user has mustChangePassword=true |

Default post-login destinations are /for-me (Student), /teacher (Teacher) and
/admin/moderation (Admin). Guards help client navigation; backend authorization
is still authoritative. /api/auth/me initializes the cookie session. On a failed
bootstrap /me call, the existing state service falls back to anonymous state;
retry/session-state redesign is not included here.

Forgot/reset password uses the backend's configured frontend reset URL. Keep the
email/token query parameters private; do not share reset-page URLs in screenshots
or issues. A temporary admin password requires a subsequent password change.
The backend seeds roles only, not demo users or a default administrator login.

## Uploads

The upload service first requests a signed URL from the authenticated API and
then PUTs the file directly to R2 using the signed Content-Type. API CORS and R2
bucket CORS are separate configurations. A signed-URL response is not proof that
the PUT succeeded; verify the upload result. Never expose R2 signing credentials
in browser configuration or log signed URLs. Real bucket setup, email delivery,
database migrations and account provisioning are documented in the backend.

## Tests, builds and dependency inspection

```sh
npm test -- --watch=false
npm run build
npm run build -- --configuration development
npm audit --package-lock-only
```

npm test without the non-watch flag is suitable for interactive development.
The configured unit-test builder uses Vitest/jsdom; no real backend credentials
are required for these tests. npm run build creates the production bundle in
`dist/school-library-client/browser`; do not commit dist, node_modules or caches.
Production budgets are defined in angular.json. A previous passing build or
audit does not establish that future package versions are safe.

There is currently no configured E2E target or npm E2E script; `ng e2e` is not an
available project verification command. Browser review evidence from Sprint 9
is scoped separately below and is not a persistent end-to-end test suite.

## API error messages

`core/http/api-error.util.ts` is the single business-error parser used by auth,
teacher submission and admin action forms. It reads 400 validation arrays before
ProblemDetails detail/legacy message fields, translates common Identity codes,
and maps network/401/403/404/409/429 to Bulgarian messages. Other statuses use
safe contextual fallbacks; raw HTML/text or 5xx diagnostics are not displayed.

The backend error contract is ProblemDetails with status/title/detail/instance
and errors for validation. Legacy 400 message bodies are still understood.
Business validation text is rendered through Angular text interpolation, not
innerHTML. Never put submitted passwords, tokens or technical diagnostics into
those business messages. Login reports invalid credentials for its own 401.
Pages retain their existing inline/toast ownership and loading cleanup; there
is no second global error interceptor, duplicate toast or automatic logout or
redirect for every failed request.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| npm ci reports ERESOLVE | The documented Angular/ngx-toastr peer conflict; use the explicit compatibility install command pending a proper library fix |
| API network/certificate error | Confirm the HTTPS backend is running, trust its certificate locally and match apiBaseUrl to its port |
| Login then /me returns 401 | Check cookies, credentials, exact backend CORS origin and browser cookie policy; the HTTP-only API profile cannot provide secure-cookie login |
| Production API returns HTML/404/405 from Pages | Deploy a fresh production build with API base URL https://api.pmgrz.com/api; inspect the login Request URL in Network |
| Deep-link refresh returns 404 | Configure the host's frontend SPA fallback |
| Password reset link is invalid/expired | Request a fresh link; do not print or share its token |
| R2 upload fails after URL creation | Check bucket CORS, signed Content-Type, file validation and URL expiry |
| Protected page redirects to login | Confirm /me succeeds; client guards cannot repair a missing/expired server session |
| Build fails a size budget | Inspect the affected bundle/style; do not disable budgets without understanding the change |

## CI

[Frontend checks](.github/workflows/frontend-checks.yml) runs on pushes to dev
and master and PRs targeting master. Pushes to ai do not trigger it; a PR from
ai to master still runs a pre-merge check. The workflow must be merged into the
appropriate branch before its push trigger can run. PR checks happen before
merge; push checks verify code that has already reached the branch.

The job uses Node 24, caches npm downloads using package-lock.json, and runs:

```sh
npm ci --legacy-peer-deps
npm test -- --watch=false
npm run build
```

CI/non-watch mode is explicit. The compatibility install flag is the existing
peer-dependency exception described above, not a fix for that conflict. There
is no continue-on-error or suppression of real install/test/build failures.
New commits cancel superseded runs for the same ref. Permissions are read-only;
no deployment, secrets, external services or database migrations are used.

Local workflow-equivalent checks and YAML validation do not establish that a
new workflow has run in GitHub. Verify its first dev push/master PR run after
integration. The backend has its own workflow in its repository. Required merge
checks need separate owner-managed branch protection; these workflows do not
configure it and cannot prevent a direct push before it happens.

## UI and accessibility review (Sprint 9)

The review used the existing Figma "01 — Screens" and "04 — Admin Users &
Password Recovery" pages as references. Layout and the semantic --sl-* palette
were retained. Muted/subtle text and warning text were darkened for readable
contrast; focus rings use the existing primary token. The document language is
Bulgarian. AppShell owns the single main landmark and a keyboard skip link;
routed page sections no longer introduce nested main landmarks.

Auth forms expose aria-invalid and conditional error associations, announce
important validation errors, and expose submitting state. Resource cards use
separate native open/save buttons so bookmark Enter activation cannot navigate.
Admin users expose consistent table/row/cell semantics, including mobile column
headers. Important moderation errors are announced as alerts.

One shared DialogFocusDirective supplies focus entry, Tab/Shift+Tab containment,
Escape output, background inertness, scroll locking and focus restoration for
the existing admin, archive and mobile navigation panels. Existing processing
close guards remain in the components. Profile navigation is a native link
list disclosure, not an ARIA menu requiring arrow-key menu semantics.

Verification in this review:

1. Login/register/forgot/reset/change password: screenshots, form semantics and
   contrast checked; invalid login and missing confirmation errors checked.
2. Student catalog/saved resources/details: rendered and contrast checked.
3. Teacher list/create/details/edit: rendered; archive Escape/focus restoration
   and keyboard native file chooser checked.
4. Admin users/details/edit/moderation: rendered; dialog focus/Tab/Escape and
   background inertness checked; responsive user list at 320/768/1440 pixels.
5. Shared navigation: keyboard skip link, mobile drawer and profile disclosure
   Escape/focus restoration checked.

The browser run used isolated synthetic API responses, not real accounts or
live SQL/storage/email. Axe WCAG A/AA checks found no violations in the 18
captured page states and the admin modal; no horizontal page overflow or
JavaScript runtime exceptions were observed in those states. This is scoped
verification, not a full WCAG certification. Native screen-reader testing,
real user datasets, real uploads and a future dark palette need separate
verification. Empty lists and limited fixture lookups do not establish that
all populated-data combinations or every loading/error variant were tested.

A follow-up screen-reader preparation check reproduced lost focus on SPA
navigation and an unchanged generic document title. AppShell now updates the
document title from the destination H1 after rendering and focuses that heading
on subsequent route activations (or main when there is no H1). Initial loading
preserves normal browser focus and the skip link. A router integration regression
covers initial focus, the destination heading/title and the main fallback.
The follow-up Chromium run passed nine assertions across accessible field names,
invalid-field descriptions, SPA focus/title, the polite recovery status region,
register/reset/change labels and modal naming/background exclusion/focus return.
Axe found no A/AA violations in six checked states. API responses were synthetic;
this run did not send email or use real accounts. All 34 unit tests and the
production build passed.

Native screen-reader acceptance remains pending: this environment has Chromium
but no installed screen reader or available desktop-control tool. Accessibility
tree and keyboard checks do not prove spoken output. To finish with NVDA/Firefox
or VoiceOver/Safari, use synthetic accounts and verify:

1. On login and route navigation, hear the correct page/heading; Tab reaches the
   skip link and every control in a sensible order.
2. Login/register/reset/change inputs announce their labels and relevant error
   descriptions; submit errors are heard without searching for them.
3. Forgot-password success is announced without moving to a real user's inbox;
   busy state and server errors are understandable without visual cues.
4. Admin temporary-password and mobile-navigation dialogs announce their names,
   keep navigation inside the dialog, hide background content and return focus
   to the opener after Escape. Also check teacher archive confirmation.
5. Record reader/browser versions and actual speech observations. Mark each
   result only after listening; avoid recording credentials or real reset links.

Persistent unit regressions cover modal focus containment/restoration/close
guards, independent card actions and password error associations. Run
`npm test -- --watch=false` and `npm run build`. The browser audit tooling was
kept outside the application; no runtime framework or npm dependency was added.
