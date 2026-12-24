---
title: Upgrading from 1.x
description: What to change when you move from version 1 to version 2.
---

2.0.0 moves to pdf.js 6 and removes the old fixed-layout components. There are
two changes to make.

## The worker path ends in `.mjs`

```diff
- workerSrc="/pdf.worker.min.js"
+ workerSrc="/pdf.worker.min.mjs"
```

Re-copy the file, since the old name no longer exists in `pdfjs-dist`:

```bash
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/
```

If you load the worker from a Content Delivery Network (CDN), update both the
version and the extension.

## `PdfViewer` is gone

`PdfViewer`, `PdfControl`,
`PdfPageViewer`, `useRxPdfViewer` and `ControlHelper` have been removed in favour of
`RxPdfViewer`, which does everything they did and lets you place the pieces
yourself. The old fixed layout is four lines:

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/file.pdf">
  <RxPdfViewer.Toolbar />
  <div style={{ display: "flex", height: "calc(100vh - 50px)" }}>
    <RxPdfViewer.Thumbnails />
    <RxPdfViewer.Pages mode="paged" />
  </div>
</RxPdfViewer>
```

`PdfViewerScroll` is gone too. Use `<RxPdfViewer.Pages mode="scroll" />`, which works
with the toolbar and thumbnails.

`documentSrc` still takes a string, a `URL` or an `ArrayBuffer`, exactly as
before.

## Smaller changes

- **The package is ES modules only**, with no CommonJS build. The previous
  `.cjs` file was never referenced by the package, so nothing used it.
- **Every class name and CSS variable starts with `rx-pdf-`** now. Names such as
  `.toolbar` and `.flex` could clash with yours. If you restyled the old names,
  rename them.
- **pdf.js's own `pdf_viewer.css` is no longer included.** If your app uses other
  pdf.js viewer parts, import that file yourself.
