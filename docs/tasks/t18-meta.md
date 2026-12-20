# T18 Site meta, favicon, self-hosted fonts, credits (owner: Cursor)
branch: t18-meta | allowed_paths: index.html, public/** , src/index.css, CREDITS.md (new), this file. Do NOT edit any .tsx file.
Do:
1. index.html: meta description ("Everyone gets paid. Few make it out. A survival sim about money pressure in real cities."), theme-color, Open Graph + Twitter card tags (title, description, image /og.png, type website), <link rel="icon" href="/favicon.svg">, apple-touch-icon.
2. public/favicon.svg: simple original mark (e.g. a coin or "PO" monogram), dark bg. public/og.png 1200x630: if you cannot render a PNG, create public/og.svg and note it in Result.
3. Self-host fonts: the game currently loads Bitter (400,600,700, 400 italic) and DM Mono (400,500) from fonts.googleapis.com via an @import in Game.tsx. Download the woff2 files (latin subset) from the official Google Fonts / GitHub release (both are SIL OFL 1.1) into public/fonts/, and add matching @font-face rules (font-display: swap) in src/index.css with the same family names. Include each font's OFL.txt in public/fonts/. The lead will remove the @import from Game.tsx.
4. CREDITS.md: fonts (name, author, license, URL), any other third-party asset found in public/ or src/ (check emoji use: system emoji, no assets), "Game © 2026 Paid Out. All rights reserved." placeholder line.
Rules (all tasks): Follow CLAUDE.md. Work ONLY inside this worktree and ONLY in allowed_paths. No new packages. Never delete files (move to _to_delete/). No real keys. Do not invent real-world numbers. Do not commit or push. Short, plain code matching the existing style.
Done when: `npm run build` passes (say so if blocked). Then append a "Result:" section to this file: what changed, files, anything left open.

Result:

`npm run build` passed.

What changed:
- `index.html`: description, theme-color `#0e0f12`, Open Graph and Twitter card (title, description, image `/og.png`, og type website, twitter card `summary_large_image`), favicon, apple touch icon.
- `public/favicon.svg`: original dark "PO" coin mark. `public/og.png` is 1200x630. `public/apple-touch-icon.png` is 180x180.
- Self-hosted latin woff2 from fonts.gstatic.com, with each font's OFL.txt from the google/fonts repo. `@font-face` for Bitter and DM Mono is in `src/index.css` (`font-display: swap`).
- Bitter roman 400, 600, and 700 share one variable file (`public/fonts/bitter/bitter-latin.woff2`). Italic 400 is `bitter-latin-italic.woff2`. DM Mono 400 and 500 are separate files.
- `unicode-range` starts at U+0020. A range starting at U+0000 is rewritten to invalid `U+??` by the CSS minifier.
- `CREDITS.md`: Bitter (Sol Matas, SIL OFL 1.1), DM Mono (Colophon Foundry, SIL OFL 1.1), system emoji only, game copyright line.
- Two identical extra copies of the Bitter roman file were moved to `_to_delete/t18-font-dupes/`.

Left open:
- Google Fonts `@import` is still in the Game.tsx copies. This task cannot edit `.tsx`. The lead removes that import.
- `og:image` and `twitter:image` are `/og.png`, as specified. A crawler needs an absolute URL when this is deployed.
