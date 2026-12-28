# TusAnkim `website/` Engineering Contract

Read `../docs/WEBSITE_AI_HANDOFF.md` before modifying this directory. This file lists the non-negotiable invariants for AI agents working on the marketing & product website.

## Stack & Isolation
- Isolated **Astro 7 + Tailwind CSS 3** static site (`output: 'static'`, `vite.build.cssMinify: 'esbuild'`).
- Keep `../tsconfig.json` (`exclude: ["website"]`), `../metro.config.js` (`WEBSITE` in `blockList`), and `../.gitignore` (`website/{node_modules,dist,.astro}/`) intact.
- Do **not** edit `../docs/{index,privacy,support,terms}.html` or `../docs/app-store/metadata-tr.md` (verified by root `npm run verify:ios`).

## Mandatory Legal, Content & Accessibility Invariants
1. **No commercial Belif fonts**: Never add `Sansa Pro` or external Google Fonts calls. Use bundled `@fontsource/plus-jakarta-sans` (latin + latin-ext).
2. **No ÖSYM / catalog leakage**: Never publish ÖSYM question text/options, raw `.apkg`/`.tuspack` files in `public/` or `dist/`, `Cloze-AnKingMaster`, `reaId`, or unverified `<img>` tags from APKG notes.
3. **Honest reference separation**: The site shows topic coverage (`Konu Kapsamı`, %92,7) only; the owner removed the %43,6 solution-support figure and the per-course `Doğrudan`/`Dolaylı` columns on 2026-12-03, so never present topic coverage as solution support or bring those figures back. Preserve the `2026/2` pre-exam `git a78ae1f` (`76/200`) vs the 26 October analysis catalogue (`82/200`, `fbd7d94`) distinction; later bundle snapshots are not automatically re-approved, and keep the independent-product Anki disclaimer in `Footer.astro`.
4. **No cross-origin app iframe**: `https://tusankim.vercel.app/` sends `X-Frame-Options: SAMEORIGIN`. Keep `#demo` as a native client-side card demo and link out in a new tab.
5. **WCAG 2.2 AA & Modern Web Guidance**:
   - Never use `#858d92`, `#b85010`, or `text-ink/45` for text. Keep `teal` (`#0e7469`), `warm` (`#a3430a`), `gradeEasy` (`#205b94`), and `inkMuted` (`#596166`).
   - Keep `<details>/<summary>` free of nested headings, native `<dialog>` free of redundant `role="dialog"` / `aria-modal`, `hidden="until-found"` panels padded only on `.tabpanel-inner`, and mobile touch targets `>= 44px`.
   - Never call vertical `scrollIntoView()` on initial load (keep `scrollY === 0` on boot).
6. **TUS regulation accuracy**: Maintain current `%5` puan kesintisi and the ÖSYM guide's weights (§4.2: Temel puanı = 0,6 T + 0,4 K; Klinik puanı = 0,4 T + 0,6 K) on `/puan-hesapla/`.
7. **One page top**: every page except the home page and `404.astro` takes its title from `src/components/PageIntro.astro`, so the title starts at the logo's left edge and at one height. A page of running text puts its body in `src/components/ReadingBody.astro`; never centre a narrow column (`scripts/pageIntro.test.ts`).
8. **One page end**: a page's only section takes `page-body`; of several, the first takes `page-body-first` and the last `page-body-last`, `py-14 sm:py-20` stands between sections. Every page then ends 5rem (3.5rem on a phone) above the footer; `verify-site.mjs` checks it.

## Required Verification
```bash
cd website && npm run build && npm run verify
# And from the repository root:
npm run quality
```
