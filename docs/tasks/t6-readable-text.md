# T6 Readable text + clearer wording (design/copy -> antigravity gemini-4-neon-high)
owner: antigravity | branch: t6-text | allowed_paths: src/versions/v0.4/Game.tsx
Do: (1) In the CSS template string (const CSS) improve text visibility: larger base font, higher contrast (WCAG AA on dark bg), stronger weight/size for key numbers (money, day, stat values, warnings), clear visual style for danger/warning/benefit text, bigger tap targets, no tiny low-opacity text. Do NOT touch the tooltip/popup classes (.tip*, [data-tip]) - another task adds them. (2) Rewrite player-facing text (ACTIONS, EVENTS, ENDINGS, TIPS, UI labels) in plain, short, simple English so the player instantly understands the situation and what each choice costs/gives. Keep ids, numbers, effects and logic unchanged. Invent no real-world data. Edit only strings and CSS; do not change engine code. No new packages.
Done when: file still parses (`npx tsc -b` or vite build passes if possible; else say so).
Result:
