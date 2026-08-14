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

## P2 — Cleanup

- [ ] Remove leftover debug `console.log(pdfjsLib)` / `console.log(pdfjsWeb)` — fires on every import in consumer apps.
  `src/pdf.ts:4`, `src/pdfWeb.ts:4`

- [ ] Remove leftover `console.log("::: Pdf viewer loaded :::")` in render path.
  `src/components/pdfViewer.tsx:184`

- [ ] Fix invalid CSS hex color `--black: #00000;` (5 digits, invalid → `.bg-Black` silently no-ops, page-number input never gets its intended background).
  `src/styles.css:4`

- [ ] Resolve license mismatch: README says "No license bro!", `package.json` says `"license": "ISC"`. Pick one and make them agree.
  `README.md`, `package.json`

- [ ] Add `react-dom` to `peerDependencies` (currently only lists `react`).
  `package.json`

- [ ] Commit a lockfile (`package-lock.json` / `yarn.lock` / `pnpm-lock.yaml`) for reproducible installs.

- [ ] **`npm run clean` (and therefore `npm run build`) is broken** — the script runs `rimraf dist`, but `rimraf` isn't listed in `devDependencies` at all, so it's missing on a fresh install. (Found while verifying P0 — worked around by calling `tsup` directly, bypassing the `clean` step, for this pass.)
  `package.json`

- [ ] Icon components use kebab-case SVG DOM attributes (`stroke-width`, `stroke-linecap`, `stroke-linejoin`) instead of React's camelCase props (`strokeWidth`, etc.) — fires a React "Invalid DOM property" warning on every render.
  `src/assets/icons/arrowLeft.tsx` and likely the other icon files (same pattern)

## P3 — Dependency upgrade

- [ ] **Upgrade `pdfjs-dist` from `3.11.174` → current (`6.2.108` as of this check).** 3 major versions behind. Review pdfjs-dist changelog for breaking API/build changes before bumping — don't jump blind. Update README's worker CDN version to match once bumped.
  `package.json:39`

## P4 — Test coverage & DX

- [ ] Replace placeholder test (`expect(1).toBe(1)`) with real coverage. Start with `ControlHelper` — it's pure state logic (pagination/zoom), easy to unit test with no DOM/canvas mocking needed.
  `src/index.test.ts`, `src/helpers/controlHelpers.ts`

- [ ] Add a rendering smoke test for `PdfViewer` (mount + basic interaction).

- [ ] Accessibility pass: toolbar buttons rely on `title` only (add `aria-label`); page-number `<input>` has no associated `<label>`.
  `src/components/pdfViewer.tsx`, `src/components/pdfControl.tsx`
