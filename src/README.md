# Frontend Application (`src`)

## Overview
Browser SPA entry point (`main.tsx`), top-level router (`App.tsx`), build metadata (`buildInfo.ts`), and client subsystems for versioned gameplay, UI components, data, engine stubs, AI stubs, and background telemetry sync.

## Interface
- Default export `App()` — routes `/support`, `/admin`, `?page=<legal>`, `?dev=1`, and versioned `<Game>` + `<LegalFooter />` `[src/App.tsx:App]`
- Build metadata exports: `APP_VERSION`, `BUILD_SHA`, `BUILD` (`${APP_VERSION}+${BUILD_SHA}`) `[src/buildInfo.ts:APP_VERSION]` `[src/buildInfo.ts:BUILD_SHA]` `[src/buildInfo.ts:BUILD]`
- Entry point: mounts `<StrictMode><ErrorBoundary><App /></ErrorBoundary><Analytics /></StrictMode>` on `#root` `[src/main.tsx:createRoot]`
- Ambient globals: `__APP_VERSION__` and `__BUILD_SHA__` `[src/vite-env.d.ts:__APP_VERSION__]` `[src/vite-env.d.ts:__BUILD_SHA__]`
- Subdirectories:
  - [./ai/README.md](./ai/README.md) — AI narrative stub (`generateNarrative`)
  - [./components/README.md](./components/README.md) — `ErrorBoundary`, global error handlers, legal pages, and `/support` form
  - [./data/README.md](./data/README.md) — shared data placeholders and World Bank ICP city price levels (`cityPrice`)
  - [./engine/README.md](./engine/README.md) — core engine pure-function stubs
  - [./sync/README.md](./sync/README.md) — `localStorage`-backed telemetry outbox (`sync`, `startSync`, `flush`)
  - [./versions/README.md](./versions/README.md) — ordered registry of lazy-loaded game versions (`v2` through `v0.6`)

## Invariants
- Route precedence in `App`: `/^\/support\/?$/` -> `/^\/admin\/?$/` -> valid `?page=` (`'privacy' | 'terms' | 'content'`) -> `dev && Admin` -> `<Game key={current.id} />` + `<LegalFooter />` `[src/App.tsx:App]` `[src/App.tsx:LEGAL]` `[src/App.tsx:readPage]`
- Local `Admin` lazy import is gated inline on `import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV === '1'` so production builds drop the chunk; `readDev()` requires `DEV_TOOLS` and `?dev=1` `[src/App.tsx:Admin]` `[src/App.tsx:readDev]`
- `readVersion()` returns `latest.id` when `!DEV_TOOLS` or `?v=` is absent/unknown; `<Game>` is keyed by `current.id` to force remount on version switches `[src/App.tsx:readVersion]` `[src/App.tsx:App]`
- `main.tsx` assumes `#root` exists (`document.getElementById('root')!`) and enables remote sync only in production (`startSync(import.meta.env.PROD)`) `[src/main.tsx:createRoot]` `[src/main.tsx:startSync]`

## Side Effects
- At module evaluation, `main.tsx` imports `./index.css`, calls `installGlobalErrorHandlers()`, calls `startSync(import.meta.env.PROD)`, and mounts the React root with Vercel `<Analytics />` `[src/main.tsx:installGlobalErrorHandlers]` `[src/main.tsx:startSync]` `[src/main.tsx:createRoot]`
- `App` subscribes to `window` `'popstate'`, pushes `?v=<next>` via `window.history.pushState` (`pick`), and lazily loads `./versions/v0.6/admin/Admin` and `AdminGate` chunks `[src/App.tsx:App]` `[src/App.tsx:pick]` `[src/App.tsx:Admin]` `[src/App.tsx:AdminGate]`

## Verification
- Run: `npm test`
