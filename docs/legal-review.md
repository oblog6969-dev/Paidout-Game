# Legal pages review (2026-12-20)

Reviewers: Codex and Antigravity (read-only). Full reports were kept locally in `.worktrees/logs/legal-review-*.md` (not committed).
This is not legal advice. A lawyer should check the final text.

Both reviewers agree on items 1-5.

## Status
Items 1-5 (High) are fixed in code (2026-12-20): Privacy rewritten (local data, Vercel, GDPR basis/transfers/rights, emails, children, deletion), the feedback button now reads "Save feedback (this device only)", Terms expanded (licence, liability, links, changes), and the owner is "Oblog" in LICENSE, CREDITS.md, Privacy and Terms. Items 6-13 are still open, except the parts of 6, 7 and 8 that the new Terms and Privacy text already covers. Filled 2026-12-22: contact email, effective date, support link. Retention period filled: 12 months. Changed 2026-12-25: Privacy now states purpose-based retention with deletion on request, not a fixed period (`/api/cleanup` still deletes game data after 12 months). Still needed from the owner: a lawyer check.

## High
1. **Privacy omits local data.** The page names only saves, settings and stats. Add: `lsg_v5_save.bak`, `lsg_errors` (50 crash logs with stack traces), `lsg_events` (500 action events), `lsg_feedback` (free text up to 1,000 chars), `lsg_runs`, `lsg_tour_done`.
2. **"Send feedback" sounds like it uploads.** The ending screen says "Send feedback ... this shapes the next version", but feedback stays in the browser. Reword the button, or say in Privacy that it is stored on this device only. Warn players not to type personal data.
3. **Vercel disclosure is thin.** State that Vercel hosting processes request data (IP, headers) and that Web Analytics is cookieless with a short-lived visitor hash. Link https://vercel.com/legal/privacy-policy and https://vercel.com/docs/analytics/privacy-policy.
4. **GDPR Art. 13 gaps.** Add legal basis (legitimate interests), recipient and US transfer (Vercel), handling of emails sent to the contact address, data-subject rights and the right to complain to an authority.
5. **Owner name mismatch.** `LICENSE` says "Oblog", `CREDITS.md` says "Paid Out", and the legal pages say `[OWNER NAME]`. Use one legal owner everywhere.

## Medium
6. **Terms.** Add an ownership and personal-use licence, acceptable use, limitation of liability with a "to the extent permitted by law" carve-out, governing law, and a third-party links clause. Replace "may change at any time" with "updates take effect from the new effective date".
7. **Age wording.** Add "we do not knowingly collect data from children under 13; email us and we will delete it". Align Terms and Privacy on minors and parental consent.
8. **CCPA.** Add "we do not sell or share personal information".
9. **Content note.** `[SUPPORT LINK]` renders as a broken link. The note lists "debt" but leaves out themes the game has: hunger, cold, illness, injury, death, mugging, crime, police and gambling. Say "not financial, legal, medical or mental-health advice". The note is only linked from the small footer.
10. **Font and library notices (OFL, MIT).** `CREDITS.md` is not served to players. Add a Credits page linking `/fonts/*/OFL.txt` and listing react, react-dom and @vercel/analytics (MIT). Fix the Bitter copyright line and the Reserved Font Name "Bitter Pro".

## Low / later
11. **AI badge.** It is unused today, so do not claim AI content yet. Before AI events ship, show a visible, accessible first-use notice (EU AI Act Art. 50) and describe in Privacy what is sent to the AI provider.
12. **Old versions.** v0.3 and v2 still `@import` Google Fonts. They are unreachable in prod; never set `VITE_ENABLE_DEV=1` on a public deploy.
13. **Title screen.** It still says "Life Survival" instead of "Paid Out".

Suggested replacement text for Privacy, Terms and the content note is in the Antigravity report.
