---
title: RxPdfViewer
description: The props of the component that loads the document.
---

`RxPdfViewer` loads the document and holds the state. It renders only its children.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `workerSrc` | `string` | — | **Required.** URL of `pdf.worker.min.mjs`. |
| `documentSrc` | `string \| URL \| ArrayBuffer` | — | **Required.** The PDF. An `ArrayBuffer` lets you show a file the user picked, with no server round trip. |
| `documentOptions` | `DocumentOptions` | — | Extra [pdf.js loading options](/rx-pdf-viewer/guides/opening-files/#extra-pdfjs-files), such as `cMapUrl` or `httpHeaders`. Read when a document loads; changing it alone does not reload. |
| `initialPage` | `number` | `1` | Page shown first, for every document loaded. Out-of-range values move to the nearest page. |
| `initialScale` | `number \| "width" \| "page"` | `1` | Zoom shown first. `1` is 100%. Kept within `0.25` to `5`. `"width"` and `"page"` start fitted, see [Fitting the page](/rx-pdf-viewer/guides/views/#fitting-the-page). |
| `onDocumentLoad` | `(pdf: PDFDocumentProxy) => void` | — | Called once the document is ready. Gives you the raw pdf.js object for anything this library does not wrap. |
| `fileName` | `string` | — | The name to [save the file](/rx-pdf-viewer/guides/download-and-print/) under. By default the one from the server or the address. |
| `onError` | `(error: Error, during: "load" \| "download" \| "print") => void` | — | Called if loading, saving or printing fails. |
| `onPageError` | `(error: Error, page: number) => void` | — | Called if a single page cannot be drawn. The other pages keep working. |
| `children` | `ReactNode` | — | Your layout. |

See [Changing the document](/rx-pdf-viewer/guides/opening-files/#changing-the-document) for what happens when
`documentSrc` changes.
