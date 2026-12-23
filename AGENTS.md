# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

FlexGet Web UI: a React/TypeScript single-page app that talks to a FlexGet
daemon's REST API (`/api/*`) for configuring and monitoring FlexGet. This
repo is the frontend only — the actual FlexGet server (and its API) lives in
a separate repo/process you point the dev proxy at.

## Stack

- React 18 + TypeScript, function components/hooks only
- State: `unstated-next` containers (`XContainer.Provider` + `useContainer`),
  not Redux
- Routing: `react-router-dom` v6
- Styling: `@emotion/react` (`css` prop, `jsxImportSource` set in
  `tsconfig.json`), MUI (`@mui/material`) components
- Forms: `formik`
- Config/YAML editor: `@monaco-editor/react` + `monaco-yaml`
- Build: webpack 5 (`webpack.config.js`) with `ts-loader` in
  `transpileOnly` mode (no Babel); `ForkTsCheckerWebpackPlugin` does the
  type checking in parallel
- Tests: Jest + `ts-jest` + Testing Library
- Package manager: yarn (classic, v1) via corepack
- Task runner: `Taskfile.yml` (go-task) wraps the yarn scripts

## Setup / running

```bash
nvm use              # .nvmrc pins 22
corepack enable       # yarn isn't on PATH otherwise for a fresh nvm-installed node
task setup            # or: yarn install
task dev              # or: yarn start  -- webpack-dev-server on :8080
```

**Use `task dev`, not bare `yarn start`.** `Taskfile.yml` declares
`dotenv: ['.env']` and loads `SERVER=http://<host>:5050` (the real FlexGet
backend to proxy `/api` to) into the process env automatically. Running
`yarn start` directly skips that, `webpack.config.js` falls back to its
`http://localhost:5050` default, and every API call — including login —
silently 504s through the dev-server proxy with no visible error in the UI.

Other tasks: `task build`, `task test`, `task test:watch`, `task lint`,
`task lint:fix`, `task typecheck`.

## Architecture

- `src/app.tsx` — entry point, mounts `<Root />`. No polyfills are
  bundled (no core-js / regenerator-runtime / whatwg-fetch): the app
  targets evergreen browsers only.
- `src/Root.tsx` — top-level providers (`ThemeProvider`, `AuthContainer`,
  `PluginContainer`, `TaskContainer`), routes for `/login` vs everything
  else, and calls each feature's `register*()` function to install it into
  the plugin registry before anything renders.
- **Plugin system** (`src/core/plugins/registry.ts`): features under
  `src/plugins/*` call `registerPlugin(path, { component, displayName, icon })`
  which dispatches a `CustomEvent` on `document`. The registry is also
  exposed on `window.registerFlexgetPlugin` / `window.subscribeFlexgetPlugins`
  — this is intentionally global so it could register from outside the
  webpack bundle. `src/core/routes/Routes.tsx` renders one `<Route>` per
  registered plugin, each behind `PrivateRoute` (redirects to `/login` if
  `AuthContainer`'s `loggedIn` is false).
- **API access** (`src/core/api/index.ts`): `useFlexgetAPI(url, method)`
  hook wraps `src/utils/fetch.ts`'s `request()`. Requests go to
  `${basename}api${url}` so the webpack-dev-server proxy (or the real
  server in production) intercepts `/api/*`. Response bodies/request
  bodies are snake_case ⇄ camelCase converted via `humps`
  (`snakeCase`/`camelize` in `utils/fetch.ts`). A 401 response flips
  `AuthContainer`'s `loggedIn` to false app-wide.
- **Auth** (`src/core/auth/`): `POST /auth/login` with `{username, password}`;
  session is a cookie set by the FlexGet server, not a token kept in JS.
  Default username is `flexget`; password is set server-side via
  `flexget web passwd <password>`.
- Feature code lives under `src/plugins/<feature>/` (config, history,
  lists, log, series, tasks) with an `index.ts` that self-registers via
  `registerPlugin`, mirrored by shared/global stuff under `src/core/`.
- Path aliases: `paths: { "*": ["./src/*"] }` in `tsconfig.json` (and
  `modules: [path.resolve('./src'), 'node_modules']` in webpack) means
  absolute imports like `import { X } from 'core/api'` resolve from `src/`,
  no `../../..` climbing.

## Gotchas learned the hard way

- **Two different Monaco instances can exist at once.** `@monaco-editor/react`
  defaults to fetching `monaco-editor` from a CDN (jsdelivr), completely
  separate from the `monaco-editor` npm package this repo bundles via
  `MonacoEditorWebpackPlugin`. `src/plugins/config/Editor.tsx` calls
  `loader.config({ monaco })` (with `monaco` imported from
  `monaco-editor/esm/vs/editor/editor.api`) specifically to force the local
  bundle — without it, `monaco-yaml`'s worker RPCs (`doValidation`,
  `findLinks`, etc.) fail with `Missing requestHandler or method: X` a
  moment after the editor's initial paint, because the CDN copy's
  `MonacoEnvironment` doesn't know about the yaml worker. If you touch
  Monaco setup, keep both the `loader.config` call *and* the
  `MonacoEditorWebpackPlugin`'s `customLanguages` entry for `yaml` in sync —
  either one alone is not enough.
- **Monaco's `exports` map hides paths we depend on.** `webpack.config.js`
  aliases `monaco-editor/esm` and `monaco-themes/themes` to get past it, and
  `Editor.tsx` hands `monaco-yaml` Monaco's internal `createWebWorker` helper,
  because `monaco-worker-manager` still uses the old API. A passing build does
  not prove this works: open the config editor and check that invalid YAML
  gets markers.
- **Import Monaco only from the lazy Config chunk.** Monaco is ~3 MiB and
  loads on demand with the `ConfigPlugin` route (`React.lazy` in
  `src/plugins/config/index.ts`). A single static `monaco-editor` /
  `monaco-themes` import from anything in the main bundle (e.g. `core/*`)
  drags all of it back into the main entrypoint. That's why the editor
  themes are registered in `src/plugins/config/Editor.tsx`, not in
  `core/theme`. Check `task build` output keeps the `main`
  entrypoint around 1 MiB.
- **`webpack.config.js` isn't watched.** Changing it requires a full dev
  server restart, not just an HMR reload.
- **Wrong-looking silence often means the proxy, not the app.** If the UI
  shows no error for an action that should clearly fail/succeed (e.g. a
  login attempt), check the webpack-dev-server proxy logs for `ECONNREFUSED`
  / `504` before assuming the React code is at fault — `utils/fetch.ts`'s
  error handling can swallow malformed (non-JSON) error bodies.
- `yarn.lock` can carry stale transitive pins from long before this repo was
  "resurrected" even when `package.json`'s semver range would allow newer —
  e.g. `@babel/preset-react` (since removed) was locked to `7.8.3`, which
  predates the `runtime: 'automatic'` JSX option, silently falling back to
  the classic transform and throwing `React is not defined` at runtime. When
  `package.json`'s range looks fine but behavior doesn't match the version
  you'd expect, check what's actually pinned in `yarn.lock`.

## Testing conventions

- Monaco-related modules are mocked in tests
  (`src/__mocks__/monacoEditor.tsx`, `monaco-editor.ts`, `monacoYaml.ts`) via
  `moduleNameMapper` in `jest.config.js` — don't expect real Monaco behavior
  under Jest.
- Coverage thresholds are enforced (`jest.config.js`:
  80% lines/statements, 60% functions/branches) and checked in CI.
- `*.spec.tsx` files sit next to the component they test; excluded from the
  TS build (`tsconfig.json`) but picked up by Jest.

## Before committing

Run `task lint` and `task typecheck` (or `task test`) — CI (`ci.yml`) runs
`yarn lint` and `yarn test --ci --coverage -i` on every push/PR to `develop`.
PRs targeting `master` are blocked by `no-master-pr.yml`; target `develop`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `Flexget/webui`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root (created lazily, when terms or decisions are settled). See `docs/agents/domain.md`.
