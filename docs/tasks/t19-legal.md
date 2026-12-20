# T19 Privacy, terms, content note, AI badge (owner: Claude Sonnet)
branch: t19-legal | allowed_paths: src/components/legal/** (new), this file. Do NOT edit App.tsx or Game.tsx; the lead wires routes.
Facts to state (do not add more data claims): browser game; saves, settings and gameplay stats stored ONLY in the player's browser localStorage (keys lsg_*); no accounts; no cookies; no ads; no tracking today. Planned later and must be stated as "may be added, this page will be updated first": hosting on Vercel, database on Neon, error reporting, privacy-friendly analytics, AI-generated story events via an AI provider.
Do:
1. Privacy.tsx: plain-language privacy policy using those facts. Placeholders exactly: [OWNER NAME], [CONTACT EMAIL], [EFFECTIVE DATE]. Sections: who we are, what is stored, where, how long, how to delete (clear site data / in-game button later), children (not directed at under 13; under-16 EU note), changes, contact.
2. Terms.tsx: short terms: 13+, game is fiction, money figures are simplified game values not financial advice, no warranty, content may change, placeholders as above.
3. ContentNote.tsx: one short card: themes of poverty, debt, homelessness, money stress; no real advice; support line placeholder [SUPPORT LINK].
4. AiBadge.tsx: tiny inline badge "AI-written" with title/aria-label "This text was written by an AI system" (for EU AI Act Art. 50 transparency); not used yet.
5. LegalPage.tsx: renders one of privacy|terms|content by prop, readable layout, back link to "/". LegalFooter.tsx: small links Privacy · Terms · Content note using ?page=privacy etc.
6. index.ts barrel export. Dark theme, inline styles or a small legal.css, mobile readable, semantic headings.
Add a note at top of Result: "Needs legal review before launch."
Rules (all tasks): Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). No real keys. Do not invent real-world numbers. Do not commit or push. Short, plain code matching the existing style.
Done when: `npm run build` passes (say so if blocked). Then append a "Result:" section to this file: what changed, files, anything left open.

## Result:
**Needs legal review before launch.**

Added src/components/legal/: Privacy.tsx, Terms.tsx, ContentNote.tsx, AiBadge.tsx, LegalPage.tsx (prop kind: privacy|terms|content, back link to "/"), LegalFooter.tsx (?page=privacy|terms|content links), styles.ts (shared inline styles, dark theme), index.ts barrel.
Placeholders kept exactly: [OWNER NAME], [CONTACT EMAIL], [EFFECTIVE DATE], [SUPPORT LINK]. Only the listed facts are stated; future items worded as "may be added, this page will be updated first".
`npx tsc -p tsconfig.app.json --noEmit` and `npm run build` pass. Nothing committed; App.tsx/Game.tsx untouched.
Open: lead must wire ?page= routing and render LegalFooter; AiBadge unused; in-game delete button is only mentioned as "may be added later"; the ContentNote [SUPPORT LINK] is used as an href placeholder.
