# Shared UI Components (`src/components`)

## Overview
Top-level React error boundary and global error-logging utilities, plus subpackages for legal disclosures and player support.

## Interface
- `reportError(err: unknown, context?: string)` — logs to `console.error` and appends an error record to `localStorage` `[src/components/ErrorBoundary.tsx:reportError]`
- Default export `ErrorBoundary` — React `Component<{ children: ReactNode }, { failed: boolean }>` with `getDerivedStateFromError`, `componentDidCatch`, `startFresh`, and `render` `[src/components/ErrorBoundary.tsx:ErrorBoundary]`
- `installGlobalErrorHandlers()` — registers `window` `'error'` and `'unhandledrejection'` listeners forwarding to `reportError` `[src/components/ErrorBoundary.tsx:installGlobalErrorHandlers]`
- Legal subpackage: [./legal/README.md](./legal/README.md) — `LegalPage`, `Privacy`, `Terms`, `ContentNote`, `AiBadge`, `LegalFooter`
- Support subpackage: [./support/README.md](./support/README.md) — `Support` page component and `sendSupport` client helper

## Invariants
- Error log persisted under `ERR_KEY` (`'lsg_errors'`) retains at most `MAX_ERRORS` (`50`) records with each stack truncated to 500 characters, and `storeError` swallows storage/JSON errors so reporting never throws `[src/components/ErrorBoundary.tsx:storeError]` `[src/components/ErrorBoundary.tsx:ERR_KEY]` `[src/components/ErrorBoundary.tsx:MAX_ERRORS]`
- `startFresh` requires `window.confirm` approval and copies `SAVE_KEY` (`'lsg_v5_save'`) to `BAK_KEY` (`'lsg_v5_save.bak'`) before removing `SAVE_KEY`; if storage throws, it returns without reloading `[src/components/ErrorBoundary.tsx:ErrorBoundary.startFresh]`
- On descendant render error, `getDerivedStateFromError` sets `state.failed = true` and renders a `role="alert"` fallback UI `[src/components/ErrorBoundary.tsx:ErrorBoundary.getDerivedStateFromError]` `[src/components/ErrorBoundary.tsx:ErrorBoundary.render]`

## Side Effects
- Writes to `console.error`, reads/writes `localStorage` keys `'lsg_errors'`, `'lsg_v5_save'`, and `'lsg_v5_save.bak'`, invokes `window.confirm`, calls `window.location.reload()`, and attaches global `window` error listeners `[src/components/ErrorBoundary.tsx:reportError]` `[src/components/ErrorBoundary.tsx:ErrorBoundary.startFresh]` `[src/components/ErrorBoundary.tsx:installGlobalErrorHandlers]`

## Verification
- Run: `npm test`
