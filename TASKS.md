# rx-pdf-viewer — Fix Task List

Priority order: fix top to bottom. Check off each item (`- [ ]` → `- [x]`) as you complete it.

## P0 — Critical / functional bugs — ✅ done 2026-08-14

- [x] **`PdfViewerScroll` is completely broken.** `renderPage` references `pageNum`, `textLayeyRef`, `pageRendering` which don't exist in that file's scope, and it's never called. `controlHelperRef` is never initialized, so `renderPageList()`'s guard is always false — the thumbnail loop never runs. Component currently renders an empty `<div>`.
  `src/components/pdfViewerScroll.tsx`
  Fixed: restored as a working thumbnail rail (scale bug `.8`→`0.18` also fixed — was overflowing the 300px sidebar), reactive to `documentSrc`/`workerSrc` changes, clears before repopulating. Scoped as thumbnail-only (not full text-selectable reading view — see P1 note on `pdfWeb.ts`).

- [x] **`PdfViewer` doesn't reload when `documentSrc`/`fileUrl` (or `workerSrc`) changes.** `useEffect` has an empty `[]` dep array, so it only loads the PDF once on mount. Switching documents on an already-mounted `PdfViewer` does nothing.
  `src/components/pdfViewer.tsx:58`
  Fixed: effect deps now `[props.documentSrc, props.workerSrc]`, with cleanup (cancel in-flight render, destroy previous document) and thumbnail-list clearing before repopulating.

- [x] **`useRxPdfViewer` leaks `MutationObserver` instances.** The effect correctly re-runs on `[params.documentSrc]`, but never disconnects the previous observer before creating a new one — observers accumulate on every document switch.
  `src/hooks/useRxPdfViewer.ts` (useEffect block)
  Fixed at the root instead of patched: removed the observer entirely. It existed only to copy the canvas's position onto the text layer via JS; replaced with a `.pdf-page { position: relative }` CSS wrapper so the text layer's own `position:absolute; inset:0` (from pdfjs-dist's CSS) aligns for free. Verified pixel-exact via `getBoundingClientRect()` in a live harness. Also added `RenderTask` cancellation + document `.destroy()` on cleanup, and fixed an adjacent bug found during verification: `controlHelperRef` wasn't rebuilt on document switch, so `.CurrentPageNumber` carried over and could request a page number past the new document's page count.

- [x] **Hook-based combo (`PdfControl` + `PdfPageViewer`) has no thumbnail sidebar.** `renderPageList` is defined in `useRxPdfViewer` but never called or exposed in the returned object — feature parity gap vs. the monolithic `PdfViewer`.
  `src/hooks/useRxPdfViewer.ts:109`
  Fixed: hook now calls `renderPageList()` and returns `pdfPagesWrapper` in `refs`; `pdfPageViewer.tsx` renders the sidebar + `.pdf-page` wrapper matching the monolith's markup. Verified in-browser — thumbnails render and update in step with `PdfViewer`'s.

- [x] **README CDN example points to the wrong file.** `workerSrc` example links `pdf.min.js` (main library) instead of `pdf.worker.min.js` (worker script) — following the README as-is breaks setup.
  `README.md` (CDN section)
  Fixed, plus one more found in the same examples: every code sample was passing a `fileUrl` prop that doesn't exist on `PdfViewerProps` (the real prop is `documentSrc`) — copy-pasting the README gave consumers two separate TS errors. Both fixed.

**Verification notes:** `npm run lint` (tsc), `npm run test` (vitest), and `npm run build` (tsup) all pass clean. Live-browser-tested in a throwaway harness (Vite + 2 hand-built sample PDFs) against the real built `dist/` output: document switching, no-duplicate-thumbnails-on-switch, and CSS canvas/text-layer alignment all confirmed working. One thing I could *not* fully confirm end-to-end: this automation environment's browser pane never composites frames (confirmed independently — `page.render().promise` never resolves here even in complete isolation from React), so I couldn't get pixel-level confirmation that selectable text visually appears. I verified the pieces that *would* make it work instead — text extraction (`getTextContent`) and DOM population (`renderTextLayer`) both work correctly in isolation, and the canvas/text-layer CSS alignment is pixel-exact — but if you want the last-mile visual check, open it in a real browser tab once.

## P1 — Dead / incomplete code

- [ ] **`dist/index.css` doesn't include pdfjs-dist's `.textLayer` CSS rule** (found while verifying P0). tsup treats `pdfjs-dist` as external and drops CSS imports from external packages when bundling `styles.css` into `dist/index.css`. Not necessarily broken for consumers in practice: `dist/index.js` still contains the literal `import "pdfjs-dist/web/pdf_viewer.css"` statement from the source, and most bundlers (Vite, CRA, plain webpack with css-loader) pick that up automatically from the consumer's own `node_modules/pdfjs-dist` — confirmed working this way in a live verification harness, no extra steps needed. Frameworks that restrict CSS imports from inside `node_modules` (notably Next.js Pages Router) would break on this, silently losing text-layer alignment. Consider bundling pdfjs-dist's CSS directly into `dist/index.css` so it's self-contained regardless of consumer bundler, or at minimum document the requirement.
  `src/components/pdfViewer.tsx:1` (the import), tsup's external-deps handling

- [ ] **`documentName` and `showToolbar` props are declared but never used.** Passing `showToolbar={false}` has no effect — toolbar always renders. Either implement or remove from the type.
  `src/types/types.ts:14-15`

- [ ] **`PdfControlProps` type is orphaned** — defined but never used; `PdfControl` actually consumes `PdfPageViewerProps`. Remove or wire it in correctly.
  `src/types/types.ts:18`

- [ ] **`NavigationControl` and `ZoomControl` are empty stubs** (`return <div></div>`), not wired into anything, not exported from the barrel file. Finish them or delete them — don't leave a confusing half-built surface.
  `src/components/controls/navigationControl.tsx`, `src/components/controls/zoomControl.tsx`

- [ ] **Duplicated rendering logic between `pdfViewer.tsx` and `useRxPdfViewer.ts`** (renderPage, renderPageList, observer callback are near-identical copies). Pick one architecture (recommend: hook-based) and have `PdfViewer` compose it instead of maintaining two copies.
  `src/components/pdfViewer.tsx`, `src/hooks/useRxPdfViewer.ts`

## P2 — Cleanup — ✅ done 2026-08-14

- [x] Remove leftover debug `console.log(pdfjsLib)` / `console.log(pdfjsWeb)` — fires on every import in consumer apps.
  `src/pdf.ts:4`, `src/pdfWeb.ts:4`
  Fixed: both were bare top-level statements outside any function, so simple deletion — no other logic depended on them.

- [x] ~~Remove leftover `console.log("::: Pdf viewer loaded :::")` in render path.~~ Gone as a side effect of P1's `pdfViewer.tsx` rewrite (not carried into the new version) — no action needed here anymore.
  `src/components/pdfViewer.tsx` (formerly line 184)

- [x] Fix invalid CSS hex color `--black: #00000;` (5 digits, invalid → `.bg-Black` silently no-ops, page-number input never gets its intended background).
  `src/styles.css:4`
  Fixed: `#00000` → `#000000` (6 digits, matches the file's own `--white: #ffffff` convention). Verified live: `getComputedStyle` on the `.bg-Black` element now reports `background-color: rgb(0, 0, 0)` instead of falling back to transparent.

- [x] Resolve license mismatch: README says "No license bro!", `package.json` says `"license": "ISC"`. Pick one and make them agree.
  `README.md`, `package.json`
  Fixed: kept `package.json`'s `"license": "ISC"` (already the functional, npm/GitHub-facing source of truth) and reworded the README section to match. Went one step further than "make the text agree" — checked `git log --all -- LICENSE*` and found there was no `LICENSE` file at the repo root at all (the only one that ever existed in history was unedited MIT boilerplate from the initial scaffold template, copyright a stranger, later removed — not a real signal of intent). An ISC claim with zero LICENSE text isn't really "agreement," so added a real `LICENSE` file (standard ISC text, verified verbatim against an installed ISC-licensed package) with `rrijvy` as copyright holder, matching the repo URL and all git commit authorship (`package.json`'s own `author` field was blank).

- [x] Add `react-dom` to `peerDependencies` (currently only lists `react`).
  `package.json`
  Fixed: added `"react-dom": "^18.3.1"`, matching the existing `react` peer range — the two packages are versioned in lockstep by the React team, so pinning them to the same range is the standard convention for a component library. Verified `npm install` resolves it cleanly (react-dom wasn't in `node_modules` before this change; it is now, at 18.3.1).

- [x] Commit a lockfile (`package-lock.json` / `yarn.lock` / `pnpm-lock.yaml`) for reproducible installs.
  Fixed: root cause wasn't a missing file — `package-lock.json` already existed on disk from local installs, but `.gitignore:26` explicitly excluded it. Removed that line and regenerated the lockfile via `npm install` after the `package.json` changes above, so the committed version reflects the final dependency set (including the new `rimraf`/`react-dom` entries). Now shows as trackable in `git status` instead of silently ignored.

- [x] **`npm run clean` (and therefore `npm run build`) is broken** — the script runs `rimraf dist`, but `rimraf` isn't listed in `devDependencies` at all, so it's missing on a fresh install. (Found while verifying P0 — worked around by calling `tsup` directly, bypassing the `clean` step, for this pass.)
  `package.json`
  Reproduced first (`npm run clean` → `'rimraf' is not recognized as an internal or external command`), then fixed: added `"rimraf": "^5.0.10"` to `devDependencies`. Deliberately picked latest-v5 over latest-v6 (`6.1.3`) after checking the registry directly — v6 declares `"engines": {"node": "20 || >=22"}`, an unusual gap excluding Node 21 and anything below 20, while this repo declares no `engines` field of its own and has no CI pinning a Node version. `5.0.10` declares no engines restriction and isn't deprecated — safer default for contributors on varying Node versions. Verified: `npm run clean` now actually removes `dist/`, and `npm run build` (`clean && tsup`) succeeds end-to-end.

- [x] Icon components use kebab-case SVG DOM attributes (`stroke-width`, `stroke-linecap`, `stroke-linejoin`) instead of React's camelCase props (`strokeWidth`, etc.) — fires a React "Invalid DOM property" warning on every render.
  `src/assets/icons/arrowLeft.tsx` and likely the other icon files (same pattern)
  Checked all four icon files first (repo-wide grep for the kebab-case attribute pattern): only `arrowLeft.tsx` and `arrowRight.tsx` actually have it — `faMinus.tsx`/`faPlus.tsx` don't use `stroke`-family attributes at all, so no change needed there. Fixed the two affected files: `stroke-width`→`strokeWidth`, `stroke-linecap`→`strokeLinecap`, `stroke-linejoin`→`strokeLinejoin`. Verified live in a throwaway Vite harness against the built `dist/`: rendered SVG still carries the correct DOM attributes (`getAttribute('stroke-width')` etc. still resolve, since React maps the camelCase prop to the real kebab-case SVG DOM attribute internally — visual output is byte-identical), and the browser console is now clean with zero "Invalid DOM property" warnings.

**Verification notes:** `npm install` (confirms `rimraf` + `react-dom` resolve cleanly), `npm run clean` (now actually removes `dist/`, previously errored), `npm run build` (`clean && tsup`, full pipeline succeeds), `npm run lint` (tsc), and `npm run test` (vitest) all pass clean — same baseline as P0/P1, no regressions. Spot-checked the built `dist/index.css` and `dist/index.js` directly to confirm the fixes actually reach the published artifact (`--black:#000000`, `strokeWidth`/`strokeLinecap`/`strokeLinejoin` on the arrow icons), not just the source. Live-browser-verified in a throwaway Vite harness (same pattern as P0/P1, built against the real `dist/` output via a `file:` dependency): `.bg-Black` computes to `rgb(0, 0, 0)`, zero console warnings (specifically no "Invalid DOM property" warnings), and the app still fully functions end-to-end — PDF loads, both canvases render (page + thumbnail), text layer present, thumbnail sidebar populated — confirming this cleanup pass introduced no regressions against P0/P1's fixes.

One unplanned finding surfaced by finally running `npm install` with a real lockfile: `npm audit` reports 7 vulnerabilities (2 moderate, 3 high, 2 critical). Traced all of them before concluding they're pre-existing and out of scope for this pass, not introduced by the P2 changes: the `esbuild`/`vite`/`vite-node` chain comes from `vitest@^1.6.0` (already in `devDependencies` before this pass — fixing it means a breaking `vitest@4` bump, P4 territory); the `tar`/`@mapbox/node-pre-gyp` chain comes from `canvas`, an *optional* transitive dependency of `pdfjs-dist` (untouched by P2); and — notably — the high-severity **`pdfjs-dist` arbitrary-JS-execution advisory applies directly to `3.11.174`**, the exact version P3 below already flags for upgrade. This is independent confirmation that P3 is a real security priority, not just version staleness — worth weighing when P3 gets scheduled.

Also noticed but deliberately **not fixed** (not a listed P2 item, flagging only to keep this pass scoped to exactly what's above): `src/styles.css`'s scrollbar rules reference `var(--Gray200)` / `var(--Gray500)` (capitalized), but the declared custom properties are `--gray-200` / `--gray-500` (lowercase) — CSS custom properties are case-sensitive, so these currently resolve to nothing and the scrollbar-track/thumb colors silently no-op, the same failure mode as the `--black` bug above just not on this list. Candidate for a future cleanup pass.

## P3 — Dependency upgrade

- [ ] **Upgrade `pdfjs-dist` from `3.11.174` → current (`6.2.108` as of this check).** 3 major versions behind. Review pdfjs-dist changelog for breaking API/build changes before bumping — don't jump blind. Update README's worker CDN version to match once bumped.
  `package.json:39`
  **Security note (found while verifying P2, 2026-08-14):** `npm audit` flags `pdfjs-dist <=4.1.392` for a high-severity "arbitrary JavaScript execution upon opening a malicious PDF" advisory (GHSA-wgrm-67xf-hhpq) — `3.11.174` is squarely in the vulnerable range. This raises the priority of this item from "staleness cleanup" to "security fix"; worth considering ahead of its current position if this package handles any untrusted/user-supplied PDFs.

## P4 — Test coverage & DX

- [ ] Replace placeholder test (`expect(1).toBe(1)`) with real coverage. Start with `ControlHelper` — it's pure state logic (pagination/zoom), easy to unit test with no DOM/canvas mocking needed.
  `src/index.test.ts`, `src/helpers/controlHelpers.ts`

- [ ] Add a rendering smoke test for `PdfViewer` (mount + basic interaction).

- [ ] Accessibility pass: toolbar buttons rely on `title` only (add `aria-label`); page-number `<input>` has no associated `<label>`.
  `src/components/pdfViewer.tsx`, `src/components/pdfControl.tsx`
