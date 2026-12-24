# Legal Components (`src/components/legal`)

## Overview
React components and shared styles for legal disclosures, privacy policy, terms of use, content warning, AI-written badge, and the footer navigation linking to legal and support pages.

## Interface
- Barrel re-exports: `Privacy`, `Terms`, `ContentNote`, `AiBadge`, `LegalPage`, `LegalFooter`, and `type LegalKind` `[src/components/legal/index.ts:Privacy]` `[src/components/legal/index.ts:Terms]` `[src/components/legal/index.ts:ContentNote]` `[src/components/legal/index.ts:AiBadge]` `[src/components/legal/index.ts:LegalPage]` `[src/components/legal/index.ts:LegalKind]` `[src/components/legal/index.ts:LegalFooter]`
- `AiBadge()`: renders an inline `<span>` badge (`AI-written`) `[src/components/legal/AiBadge.tsx:AiBadge]`
- `ContentNote()`: renders an `<article>` content warning linking to `https://paidout.vercel.app/support` `[src/components/legal/ContentNote.tsx:ContentNote]`
- `LegalFooter()`: renders a `<footer>` with links to `/?page=privacy`, `/?page=terms`, `/?page=content`, and `/support` `[src/components/legal/LegalFooter.tsx:LegalFooter]`
- `LegalPage({ kind }: { kind: LegalKind })`: renders `<main>` with a `/` back link and the matching legal article (`'privacy' | 'terms' | 'content'`) `[src/components/legal/LegalPage.tsx:LegalPage]` `[src/components/legal/LegalPage.tsx:LegalKind]`
- `Privacy()` and `Terms()`: render `<article>` sections for Privacy Policy and Terms of Use `[src/components/legal/Privacy.tsx:Privacy]` `[src/components/legal/Terms.tsx:Terms]`
- Shared `CSSProperties` constants: `page`, `h1`, `h2`, `link`, `muted` `[src/components/legal/styles.ts:page]` `[src/components/legal/styles.ts:h1]` `[src/components/legal/styles.ts:h2]` `[src/components/legal/styles.ts:link]` `[src/components/legal/styles.ts:muted]`

## Invariants
- `LegalPage` accepts only `LegalKind` (`'privacy' | 'terms' | 'content'`) and renders at most one matching section via strict equality checks `[src/components/legal/LegalPage.tsx:LegalKind]` `[src/components/legal/LegalPage.tsx:LegalPage]`
- External links in `Privacy` using `target="_blank"` include `rel="noopener noreferrer"` `[src/components/legal/Privacy.tsx:Privacy]`
- `AiBadge` uses the same string (`'This text was written by an AI system'`) for both `title` and `aria-label` `[src/components/legal/AiBadge.tsx:AiBadge]`

## Side Effects
- None

## Verification
- Run: `npm test`
