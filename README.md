# rx-pdf-viewer

`rx-pdf-viewer` is a lightweight PDF viewer for React that allows text selection if available. It leverages the `pdfjs-dist` library under the hood to render PDFs.

## Features

- Render PDFs in your React applications.
- Supports text selection.
- Thumbnail sidebar and toolbar (page navigation, zoom) included, or compose your own layout from the individual pieces.
- Simple and easy to use.

## Requirements

- React `^18.3.1` and React DOM `^18.3.1` (declared peer dependencies — other versions aren't tested against).
- A browser environment. Every component here renders a `<canvas>` and reads/writes real DOM refs, so none of it works during server-side rendering. If you're on Next.js App Router (or any other React Server Components setup), add `"use client"` to the top of whichever file renders it.

## Installation

```bash
npm install rx-pdf-viewer
```

## Quick start

This is a complete, working example — nothing else needed beyond swapping in a real PDF URL:

```tsx
import { PdfViewer } from "rx-pdf-viewer";
import "rx-pdf-viewer/dist/index.css";

function App() {
  return (
    <PdfViewer
      workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/6.2.108/pdf.worker.min.mjs"
      documentSrc="path/to/your/file.pdf"
    />
  );
}

export default App;
```

Two things in that example matter more than they look:

- **The CSS import is required, not optional.** It's shipped as a separate file rather than bundled into the JS, so it needs importing once, yourself, anywhere in your app. Without it, the toolbar is unstyled, the layout breaks (thumbnail sidebar/canvas sizing), and — less obviously — the invisible text layer that makes text selectable stops lining up with the rendered glyphs. If any of that looks wrong, this is almost always why.
- **`workerSrc` here points at a CDN** so this example works with zero extra setup. That's fine for trying things out; see [Worker script setup](#worker-script-setup) below for hosting the file yourself, which most production apps will want.

## Props

`PdfViewer` accepts:

| Prop | Type | Required | Description |
| --- | --- | --- | --- |
| `workerSrc` | `string` | Yes | URL to the PDF.js worker script (see [Worker script setup](#worker-script-setup)). |
| `documentSrc` | `string \| URL \| ArrayBuffer` | Yes | The PDF document to display. |
| `documentName` | `string` | No | Rendered as a label in the toolbar, if provided. |
| `showToolbar` | `boolean` | No — default `true` | Set to `false` to render just the PDF and thumbnail sidebar, with no toolbar. |
| `onError` | `(error: Error) => void` | No | Called when the document fails to load, or a page fails to render — a bad URL, a corrupt file, a password-protected PDF, a network failure, etc. Errors are always logged via `console.error` too, whether or not this is provided. |

## Handling errors

By default, a failed load is only logged to the console. Pass `onError` to react to it in your own UI — for example, to show a fallback message instead of a blank viewer:

```tsx
import { useState } from "react";
import { PdfViewer } from "rx-pdf-viewer";
import "rx-pdf-viewer/dist/index.css";

function App() {
  const [loadError, setLoadError] = useState<string | null>(null);

  return (
    <>
      {loadError && <p role="alert">Couldn't load this PDF: {loadError}</p>}
      <PdfViewer
        workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/6.2.108/pdf.worker.min.mjs"
        documentSrc="path/to/your/file.pdf"
        onError={(error) => setLoadError(error.message)}
      />
    </>
  );
}
```

Note that switching to a document that fails to load doesn't clear whatever loaded successfully before it — the viewer keeps showing the last good document rather than going blank, and leaves it to you (via `onError`) to decide how to surface the failure.

## Worker script setup

Ensure you have the `pdf.worker.min.mjs` file available in your public directory, or at a location accessible via the URL you provide to `workerSrc`.

#### Downloading it yourself

Get `pdf.worker.min.mjs` from the [pdfjs-dist package](https://www.npmjs.com/package/pdfjs-dist) (also available on [GitHub](https://github.com/mozilla/pdf.js)) — it ships inside `pdfjs-dist/build/`. Place it in your public directory and point `workerSrc` at it:

```tsx
<PdfViewer workerSrc={`${window.location.origin}/pdf.worker.min.mjs`} documentSrc="path/to/your/file.pdf" />
```

#### Using a CDN instead

```tsx
<PdfViewer workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/6.2.108/pdf.worker.min.mjs" documentSrc="path/to/your/file.pdf" />
```

> Note the `.mjs` extension — as of pdfjs-dist v4+ the worker script (and the library itself) ships as an ES module only; there is no `.js` build anymore.

Either way, the version in the URL/filename should match the `pdfjs-dist` version this package depends on (currently `6.2.108` — see [Acknowledgements](#acknowledgements)) to avoid a version mismatch between the worker and the library driving it.

## Composing your own layout

`PdfViewer` is a convenience wrapper — the pieces it's built from are exported too, for when you want a different layout than its built-in toolbar:

- **`useRxPdfViewer({ workerSrc, documentSrc, onError? })`** — the hook that actually loads and renders the document. Returns `{ pdfControls, refs }`:
  - **`pdfControls`** — pagination/zoom state and actions, if you want to build your own buttons instead of using `NavigationControl`/`ZoomControl`:
    - `CurrentPageNumber`, `TotalPages`, `CurrentScaleValue`, `IsPageRendering` — current state. These are plain public fields, not read-only, but setting them directly won't trigger a re-render — go through the methods below, or the displayed page/zoom will desync from these values.
    - `RenderNextPage()`, `RenderPreviousPage()`, `JumpToPage(pageNumber: number)` — page navigation; each is a no-op past the first/last page or while `IsPageRendering` is true.
    - `ZoomIn()`, `ZoomOut()` — zoom in/out in 0.5 steps, similarly bounded.
  - **`refs`** — the DOM refs `PdfPageViewer` attaches internally (canvas, text layer, thumbnail list, and more). Only relevant if you're replacing `PdfPageViewer` itself rather than composing around it — its source is short and is the actual spec for the markup/refs it expects.
- **`PdfControl`** + **`PdfPageViewer`** — pass the same hook result to both to reproduce `PdfViewer`'s toolbar-plus-page-and-thumbnails layout by hand:

  ```tsx
  import { useRxPdfViewer, PdfControl, PdfPageViewer } from "rx-pdf-viewer";
  import "rx-pdf-viewer/dist/index.css";

  function CustomViewer() {
    const pdfViewerHook = useRxPdfViewer({ workerSrc: "...", documentSrc: "..." });
    return (
      <div>
        <PdfControl pdfViewerHook={pdfViewerHook} />
        <PdfPageViewer pdfViewerHook={pdfViewerHook} />
      </div>
    );
  }
  ```

- **`NavigationControl`** / **`ZoomControl`** — the two halves `PdfControl` is made of (previous/next/jump-to-page, and zoom in/out), usable standalone if you want to place them separately from each other.
- **`PdfViewerScroll`** — just the thumbnail rail, no toolbar, if that's all you need. Takes `{ workerSrc, documentSrc, onError? }` directly (no hook required).

## TypeScript

Types are exported alongside the components — nothing extra to install:

```ts
import type { PdfViewerProps, PdfPageViewerProps, PdfViewerHookParams, RxPdfViewerHookType } from "rx-pdf-viewer";
```

| Type | What it is |
| --- | --- |
| `PdfViewerProps` | `PdfViewer`'s props. |
| `PdfPageViewerProps` | The `{ pdfViewerHook }` shape `PdfControl`, `PdfPageViewer`, `NavigationControl`, and `ZoomControl` all take. |
| `PdfViewerHookParams` | `useRxPdfViewer`'s input. |
| `RxPdfViewerHookType` | `useRxPdfViewer`'s return type — what a `pdfViewerHook` prop actually is. |

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Toolbar unstyled, layout looks broken, or PDF text can't be selected | The stylesheet was never imported | `import "rx-pdf-viewer/dist/index.css";` once, anywhere in your app |
| Blank viewer, console shows a 404 for `pdf.worker.min.js` | Wrong worker filename — pdfjs-dist v4+ is ESM-only | Use `pdf.worker.min.mjs`, not `.js` |
| Blank viewer, no console error | A document load failure isn't being surfaced anywhere | Pass `onError` (see [Handling errors](#handling-errors)) to see what actually went wrong |
| Throws, or silently doesn't render, in Next.js App Router (or another RSC framework) | Server Components can't use refs/canvas/other DOM APIs this library needs | Add `"use client"` to the top of the file that renders it |

## Contributing

Contributions are welcome! Please open an issue or submit a pull request if you have any improvements or bug fixes.

## License

This project is licensed under the [ISC License](./LICENSE).

## Acknowledgements

This project uses the `pdfjs-dist` library for rendering PDF documents. Right now it uses 6.2.108.
