# Support Component (`src/components/support`)

## Overview
Provides the `/support` contact page React component and HTTP submission helper for posting player support inquiries to `/api/support`.

## Interface
- `sendSupport(body: Record<string, unknown>, send: typeof fetch = fetch): Promise<string | null>` — POSTs JSON to `/api/support` and resolves to `null` when stored or an error message string `[src/components/support/Support.tsx:sendSupport]`
- Default export `Support()` — renders the `<main>` support page with navigation links (`/`, `mailto:oblog6969@gmail.com`, `/?page=privacy`), support form (`name`, `email`, `message`, hidden honeypot `website`), error alert (`role="alert"`), and confirmation status (`role="status"`) `[src/components/support/Support.tsx:Support]`

## Invariants
- `sendSupport` returns `null` only when `res.ok` is `true` and parsed JSON `reply.stored === true`; returns `BUSY` on HTTP `429` or `reply.stored === false`, `'Please check your name, email and message.'` on HTTP `400`, and `FAILED` on all other errors `[src/components/support/Support.tsx:sendSupport]`
- `Support` state is strictly `'idle' | 'sending' | 'sent'`; form submission is ignored while `state === 'sending'`, disables the submit button while sending, and transitions to `'sent'` only when `sendSupport` resolves to `null` `[src/components/support/Support.tsx:Support]`
- Form inputs enforce `name` (`required`, `maxLength=100`), `email` (`type="email"`, `required`, `maxLength=254`), `message` (`required`, `maxLength=2000`), and hidden honeypot `website` (`aria-hidden="true"`, `tabIndex=-1`, `autoComplete="off"`) `[src/components/support/Support.tsx:Support]`

## Side Effects
- Sends an HTTP `POST` request to `/api/support` with `content-type: application/json` via `send` (defaulting to global `fetch`) `[src/components/support/Support.tsx:sendSupport]`
- Calls `e.preventDefault()` on submit and updates local React state (`setState`, `setError`) `[src/components/support/Support.tsx:Support]`

## Verification
- Run: `npm test`
