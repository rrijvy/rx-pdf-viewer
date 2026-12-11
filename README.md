# rx-pdf-viewer

A lightweight PDF viewer for React, built on [pdf.js](https://mozilla.github.io/pdf.js/).
It renders pages to a canvas and lays a real text layer on top, so text stays
selectable and searchable by the browser.

Its main idea is that **your app owns the layout**. The library manages the
document, the page state and the controls — but you decide where every control
goes, including into parts of the page that are not even inside your React tree.

```bash
npm install rx-pdf-viewer
```

---

## Contents

- [Requirements](#requirements)
- [Upgrading from 1.x](#upgrading-from-1x)
- [Quick start](#quick-start)
- [Step 1: the worker file](#step-1-the-worker-file)
- [Step 2: the styles](#step-2-the-styles)
- [The slot API](#the-slot-api)
  - [`RxPdfViewer` props](#rxpdfviewer-props)
  - [Slot reference](#slot-reference)
  - [Rendering into a node outside React](#rendering-into-a-node-outside-react)
  - [`useRxPdf`](#userxpdf)
- [Framework setup](#framework-setup)
- [Recipes](#recipes)
- [Continuous scrolling](#continuous-scrolling)
- [TypeScript](#typescript)
- [Troubleshooting](#troubleshooting)
- [Testing your own app](#testing-your-own-app)
- [Developing this library](#developing-this-library)
  - [The browser demo](#the-browser-demo)

---

## Requirements

| | |
| --- | --- |
| React | 18 or newer |
| react-dom | 18 or newer (used for the portal escape hatch) |
| Bundler | One that handles ES modules and Cascading Style Sheets (CSS) imports — Vite, webpack 5, Next.js, Parcel |
| pdf.js | 6.5.438, installed for you as a dependency |

This package is **ES modules only**, because pdf.js 6 is. There is no CommonJS
(`require`) build. Every current bundler handles this; a plain `require()` from
Node does not.

React and react-dom are **peer dependencies**, so your app supplies them. You
almost certainly have both already.

---

## Upgrading from 1.x

2.0.0 moves to pdf.js 6 and removes the old fixed-layout components. There are
two changes to make.

**1. The worker path gained an `.mjs` extension.**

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

**2. `PdfViewer` and friends are gone.** `PdfViewer`, `PdfControl`,
`PdfPageViewer` and `useRxPdfViewer` have been removed in favour of
`RxPdfViewer`, which does everything they did and lets you place the pieces
yourself. The old fixed layout is four lines:

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/file.pdf">
  <RxPdfViewer.Toolbar />
  <div style={{ display: "flex", height: "calc(100vh - 50px)" }}>
    <RxPdfViewer.Thumbnails />
    <div style={{ flex: 1, overflow: "auto", textAlign: "center" }}>
      <RxPdfViewer.Page />
    </div>
  </div>
</RxPdfViewer>
```

`documentSrc` still takes a string, a `URL` or an `ArrayBuffer`, exactly as
before.

Two smaller notes:

- **The package is ES modules only**, with no CommonJS build. The previous
  `.cjs` file was never referenced by the package, so nothing used it.
- **The page-number box has its own class** now, `rx-pdf-page-input`. 1.x
  styled every `<input>` on the page, which leaked into host apps.

---

## Quick start

```tsx
import { RxPdfViewer } from "rx-pdf-viewer";
import "rx-pdf-viewer/dist/index.css";

export default function Reader() {
  return (
    <RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/sample.pdf">
      <RxPdfViewer.Toolbar />
      <div style={{ display: "flex", height: "90vh" }}>
        <RxPdfViewer.Thumbnails />
        <div style={{ flex: 1, overflow: "auto", textAlign: "center" }}>
          <RxPdfViewer.Page />
        </div>
      </div>
    </RxPdfViewer>
  );
}
```

That is the whole viewer. Two things have to be set up once, though, and
missing either of them is the usual reason a blank box appears: the **worker
file** and the **styles**.

---

## Step 1: the worker file

pdf.js does its parsing in a Web Worker, which is a separate script the browser
loads by URL at runtime. The library cannot guess that URL, so you pass it as
`workerSrc`. The file must be reachable over Hypertext Transfer Protocol (HTTP)
from your app.

Pick one of these three.

### Option A — copy it into your public folder (recommended)

Most reliable, and keeps working offline.

```bash
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/
```

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/sample.pdf">
```

> The worker is `pdf.worker.min.mjs`, with an `.mjs` extension. In pdf.js 5 and
> earlier it was `pdf.worker.min.js`. If you are upgrading from
> rx-pdf-viewer 1.x, this path has to change.

To stop it going stale when pdf.js is upgraded, do the copy in a script instead
of by hand:

```json
{
  "scripts": {
    "postinstall": "cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/"
  }
}
```

On Windows, use `copy node_modules\\pdfjs-dist\\build\\pdf.worker.min.mjs public\\`.

### Option B — let your bundler produce the URL

Vite and webpack 5 both understand this, and the version can never drift from
your installed pdf.js:

```tsx
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url"; // Vite

<RxPdfViewer workerSrc={workerSrc} documentSrc="/sample.pdf">
```

```tsx
// webpack 5
const workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
```

### Option C — a Content Delivery Network (CDN)

Quickest to try, but it adds a third-party request and the version **must**
match the pdf.js this library ships (6.5.438):

```tsx
<RxPdfViewer
  workerSrc="https://unpkg.com/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs"
  documentSrc="/sample.pdf"
>
```

> Point `workerSrc` at `pdf.worker.min.mjs`, not `pdf.min.mjs`. They are
> different files, and the second one fails in a way that is hard to read.

---

## Step 2: the styles

```tsx
import "rx-pdf-viewer/dist/index.css";
```

Import it once, anywhere that runs before the viewer; your entry file is a good
place.

Two separate stylesheets are involved, and it helps to know which does what:

- **`rx-pdf-viewer/dist/index.css`** is this library's own look — the toolbar,
  the buttons, the thumbnail strip, and the custom properties the pdf.js text
  layer needs. Import it yourself, as above.
- **pdf.js's `pdf_viewer.css`** positions the selectable text over the page.
  You do *not* import this one: the library's JavaScript imports it, so your
  bundler pulls it in automatically. This is why a bundler that can handle a
  CSS import is a requirement.

If text selection highlights the wrong place, the missing piece is almost
always the first file. To restyle the library's defaults, pass your own
`className` to each slot — see [Slot reference](#slot-reference) — and they
step aside.

---

## The slot API

`RxPdfViewer` loads the document and holds all the state, but renders **nothing
of its own except its children**. Every piece of the viewer is a *slot* you
place in your own markup. Slots talk to the provider through React context, so
you never thread props through your layout.

```tsx
<RxPdfViewer workerSrc={workerSrc} documentSrc="/report.pdf">
  <MyAppHeader>
    <RxPdfViewer.PageControls />
    <RxPdfViewer.ZoomControls />
  </MyAppHeader>

  <MySidebar>
    <RxPdfViewer.Thumbnails />
  </MySidebar>

  <MyMainArea>
    <RxPdfViewer.Page />
  </MyMainArea>
</RxPdfViewer>
```

Nesting depth does not matter. A slot can sit inside your own components, a
modal, a collapsed drawer — anywhere below the provider.

Every slot is also a plain named export, if you prefer that to the dotted form:

```tsx
import { RxPdfViewer, Page, Toolbar, Thumbnails } from "rx-pdf-viewer";
```

### `RxPdfViewer` props

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `workerSrc` | `string` | — | **Required.** URL of `pdf.worker.min.mjs`. |
| `documentSrc` | `string \| URL \| ArrayBuffer` | — | **Required.** The PDF. An `ArrayBuffer` lets you show a file the user picked, with no server round trip. |
| `initialPage` | `number` | `1` | Page shown first. |
| `initialScale` | `number` | `1` | Zoom shown first. `1` is 100%. |
| `onDocumentLoad` | `(pdf: PDFDocumentProxy) => void` | — | Called once the document is ready. Gives you the raw pdf.js object for metadata, outlines, and anything this library does not wrap. |
| `onError` | `(error: Error) => void` | — | Called if loading fails. |
| `children` | `ReactNode` | — | Your layout. |

Changing `documentSrc` loads the new document and releases the old one. The
previous document is also released when the provider unmounts, so the worker
does not leak.

### Slot reference

Every slot accepts `className`, `style`, and `container`
([see below](#rendering-into-a-node-outside-react)). Buttons also accept
`title` and `children`.

**Display**

| Slot | Renders | Extra props |
| --- | --- | --- |
| `RxPdfViewer.Page` | The page canvas and its text layer | `pageNumber?: number` — pin it to one page instead of following the current one. Useful for a side-by-side or print preview. |
| `RxPdfViewer.Thumbnails` | A clickable preview per page; clicking jumps to it | `scale?: number` (default `0.18`), `hidePageNumbers?: boolean` |

**Grouped controls**

| Slot | Contains |
| --- | --- |
| `RxPdfViewer.Toolbar` | `PageControls` + `ZoomControls`. Pass `children` to supply your own arrangement instead. |
| `RxPdfViewer.PageControls` | Previous, page box, `/`, total, next |
| `RxPdfViewer.ZoomControls` | Zoom out, zoom level, zoom in |

**Individual controls**

| Slot | Renders | Notes |
| --- | --- | --- |
| `RxPdfViewer.PreviousPageButton` | A button | Disabled on page 1 and while a page is painting |
| `RxPdfViewer.NextPageButton` | A button | Disabled on the last page and while painting |
| `RxPdfViewer.PageInput` | A number box | Commits on Enter or blur; an out-of-range value is rejected and the old one restored |
| `RxPdfViewer.PageCount` | The total, as text | |
| `RxPdfViewer.ZoomInButton` | A button | Disabled past 500% |
| `RxPdfViewer.ZoomOutButton` | A button | Disabled at 50% |
| `RxPdfViewer.ZoomLevel` | The zoom as a percentage, e.g. `150%` | |

Swapping a button's icon and label:

```tsx
<RxPdfViewer.NextPageButton className="my-button" title="Go forward">
  <ChevronRightIcon />
</RxPdfViewer.NextPageButton>
```

### Rendering into a node outside React

Sometimes the place a control belongs is not part of your React tree at all — a
toolbar rendered by an older template, a third-party application shell, a
header owned by another framework. Pass that element as `container` and the
slot is rendered into it with a React portal, while staying wired to the same
viewer state:

```tsx
const [toolbarNode, setToolbarNode] = useState<HTMLElement | null>(null);

useEffect(() => {
  setToolbarNode(document.getElementById("legacy-toolbar"));
}, []);

<RxPdfViewer workerSrc={workerSrc} documentSrc="/report.pdf">
  <RxPdfViewer.Toolbar container={toolbarNode} />
  <RxPdfViewer.Page />
</RxPdfViewer>;
```

Look the node up in an effect rather than during render, so the element exists
by the time the portal needs it. `container={null}` is safe — the slot simply
renders in place, which is also what happens when you leave the prop out.

### `useRxPdf`

Gives you the same state and actions the slots use, so you can build controls
entirely your own. It must be called inside `<RxPdfViewer>`; outside, it throws
a clear error rather than silently doing nothing.

```tsx
import { useRxPdf } from "rx-pdf-viewer";

function MyPager() {
  const { currentPage, totalPages, nextPage, previousPage, canGoNext, canGoPrevious } = useRxPdf();

  return (
    <div>
      <button onClick={previousPage} disabled={!canGoPrevious}>Back</button>
      <span>{currentPage} of {totalPages}</span>
      <button onClick={nextPage} disabled={!canGoNext}>Forward</button>
    </div>
  );
}
```

**State**

| Field | Type | Meaning |
| --- | --- | --- |
| `pdf` | `PDFDocumentProxy \| undefined` | The raw pdf.js document, once loaded |
| `totalPages` | `number` | `0` until the document loads |
| `currentPage` | `number` | 1-based |
| `scale` | `number` | `1` is 100% |
| `isRendering` | `boolean` | True while a page is painting |
| `isLoading` | `boolean` | True until the document loads or fails |
| `error` | `Error \| undefined` | Set if loading failed |
| `canGoNext` / `canGoPrevious` | `boolean` | False at the ends, and while painting |
| `canZoomIn` / `canZoomOut` | `boolean` | False at the limits, and while painting |

**Actions**

| Action | Signature | Notes |
| --- | --- | --- |
| `goToPage` | `(page: number) => void` | Ignored if out of range |
| `nextPage` / `previousPage` | `() => void` | Ignored at the ends |
| `zoomIn` / `zoomOut` | `() => void` | Steps of `0.5` |
| `setScale` | `(scale: number) => void` | Any value from `0.5` to `5.5` |
| `resetScale` | `() => void` | Back to `1` |

Every action keeps a stable identity across renders, so it is safe in a
dependency array. All of them are ignored while `isRendering` is true, which is
what stops a fast click from starting two renders on the same canvas.

---

## Framework setup

### Vite

Nothing special beyond the worker. Option B is the neatest:

```tsx
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "rx-pdf-viewer/dist/index.css";
```

### Next.js (App Router)

The viewer touches `window`, `document` and canvas, so it has to run in the
browser. Mark the component that uses it with `"use client"`:

```tsx
// app/reader/pdf-reader.tsx
"use client";

import { RxPdfViewer } from "rx-pdf-viewer";
import "rx-pdf-viewer/dist/index.css";

export default function PdfReader({ url }: { url: string }) {
  return (
    <RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc={url}>
      <RxPdfViewer.Toolbar />
      <RxPdfViewer.Page />
    </RxPdfViewer>
  );
}
```

If you hit a server-rendering error anyway, load it with no server render at
all:

```tsx
// app/reader/page.tsx
import dynamic from "next/dynamic";

const PdfReader = dynamic(() => import("./pdf-reader"), { ssr: false });

export default function Page() {
  return <PdfReader url="/sample.pdf" />;
}
```

Put `pdf.worker.min.mjs` in `public/`, which is where `/pdf.worker.min.mjs`
resolves to.

### Next.js (Pages Router)

Same, with `dynamic(..., { ssr: false })` and no `"use client"` needed.

### Create React App / webpack

Copy the worker into `public/` (Option A) and import the CSS in `src/index.js`.

---

## Recipes

### A loading and error state

```tsx
function Status() {
  const { isLoading, error, totalPages } = useRxPdf();

  if (isLoading) return <p>Loading…</p>;
  if (error) return <p role="alert">Could not open this file: {error.message}</p>;
  return <p>{totalPages} pages</p>;
}
```

### Show a file the user picked

```tsx
function LocalFileReader() {
  const [buffer, setBuffer] = useState<ArrayBuffer>();

  const onPick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) setBuffer(await file.arrayBuffer());
  };

  return (
    <>
      <input type="file" accept="application/pdf" onChange={onPick} />
      {buffer && (
        <RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc={buffer}>
          <RxPdfViewer.Toolbar />
          <RxPdfViewer.Page />
        </RxPdfViewer>
      )}
    </>
  );
}
```

### Keyboard shortcuts

```tsx
function Shortcuts() {
  const { nextPage, previousPage } = useRxPdf();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") nextPage();
      if (event.key === "ArrowLeft") previousPage();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nextPage, previousPage]);

  return null;
}
```

### A zoom dropdown instead of buttons

```tsx
function ZoomPicker() {
  const { scale, setScale } = useRxPdf();

  return (
    <select value={scale} onChange={(event) => setScale(Number(event.target.value))}>
      {[0.5, 1, 1.5, 2, 3].map((value) => (
        <option key={value} value={value}>{value * 100}%</option>
      ))}
    </select>
  );
}
```

### Read the document's own metadata

`onDocumentLoad` hands you the pdf.js document, so anything this library does
not wrap is still available:

```tsx
<RxPdfViewer
  workerSrc={workerSrc}
  documentSrc={url}
  onDocumentLoad={async (pdf) => {
    const { info } = await pdf.getMetadata();
    console.log(info);
  }}
>
```

### Two pages side by side

```tsx
const { currentPage } = useRxPdf();

<div style={{ display: "flex", gap: 16 }}>
  <RxPdfViewer.Page pageNumber={currentPage} />
  <RxPdfViewer.Page pageNumber={currentPage + 1} />
</div>;
```

---

## Continuous scrolling

`PdfViewerScroll` is a standalone component that lays every page out in one
scrollable column, each with its own text layer. It does not use the slot API
and takes no toolbar.

```tsx
import { PdfViewerScroll } from "rx-pdf-viewer";

<PdfViewerScroll workerSrc="/pdf.worker.min.mjs" documentSrc="/report.pdf" scale={1.2} />;
```

| Prop | Type | Default |
| --- | --- | --- |
| `workerSrc` | `string` | — |
| `documentSrc` | `string \| URL \| ArrayBuffer` | — |
| `scale` | `number` | `1` |

It renders **every page up front**, so a long document costs a lot of memory.
For a hundred-page file, prefer `RxPdfViewer` with a single `Page`.

---

## TypeScript

The package ships its own types; nothing extra to install. The useful ones:

```ts
import type {
  RxPdfViewerProps,
  RxPdfContextValue,
  SlotProps,
  PageSlotProps,
  ThumbnailsSlotProps,
  ButtonSlotProps,
  PdfViewerScrollProps,
} from "rx-pdf-viewer";
```

`RxPdfContextValue` is what `useRxPdf()` returns, which is handy when passing
viewer state into a function of your own.

---

## Troubleshooting

| What you see | Usual cause |
| --- | --- |
| Blank area, console mentions the worker | `workerSrc` is wrong, or points at `pdf.min.mjs` instead of `pdf.worker.min.mjs` |
| Worked on 1.x, broken after upgrading | The worker file is now `pdf.worker.min.mjs`. See [the worker file](#step-1-the-worker-file) |
| `require() of ES Module` | This package is ESM only. Import it, do not `require()` it |
| Page renders, but selecting text highlights the wrong place | `rx-pdf-viewer/dist/index.css` was never imported |
| `useRxPdf must be called inside <RxPdfViewer>` | The component calling it is not under the provider — check it is a child, not a sibling |
| `window is not defined` / `document is not defined` | Server-side rendering. See [Next.js](#nextjs-app-router) |
| `getDocument` type error in your own pdf.js code | pdf.js 6 wants `getDocument({ url })`, not `getDocument(url)` |
| Worker fails only in production | The worker file is not deployed. Confirm it is in your published `public/` output |
| `Setting up fake worker failed` | The `workerSrc` URL returns HTML (usually your app's 404 page) instead of JavaScript |
| Thumbnails are slow on a big file | Every thumbnail renders at once. Lower `scale`, or leave `Thumbnails` out |

---

## Testing your own app

pdf.js needs a worker and a real canvas, so it does not run under jsdom. Mock
it in your own tests:

```ts
vi.mock("rx-pdf-viewer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("rx-pdf-viewer")>()),
  RxPdfViewer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
```

If you want to test against the real components, you also need a 2D canvas
stub, because jsdom's `getContext` returns `null`. This repository's
`src/test/setup.ts` is a working example you can copy.

---

## Developing this library

```bash
npm install
npm run lint          # type-check with tsc
npm test              # run the test suite once
npm run test:watch    # re-run on change
npm run test:coverage # coverage report
npm run build         # emit dist/ with tsup
```

Tests use vitest with Testing Library, in two layers:

- **Component tests** run under jsdom with pdf.js replaced by a stub
  (`src/test/pdfMock.ts`) that records what the library asked it to render. Fast,
  and the assertions are about behaviour rather than pixels.
- **Integration tests** (`src/test/realPdfjs.test.ts`) run under node against
  the **real** pdf.js, loading a PDF built in memory by
  `src/test/fixtures/makePdf.ts`. These exist so that a change in pdf.js's own
  API is caught, which the mocked tests cannot see.

Running the suite prints one pdf.js warning, `Please use the legacy build in
Node.js environments`. That is expected: one test imports the package entry
point — and so the browser build of pdf.js — to check every export is present,
and jsdom is not a real browser.

Rasterising a page is **not** covered by the tests. That needs a real canvas,
so check it in the browser demo below before publishing.

### The browser demo

`demo/` is a small Vite app that mounts the library against a three-page PDF.
Use it to see real drawing: canvas output, text-layer alignment, text
selection, zoom, paging, thumbnails and the continuous-scroll viewer.

```bash
npm run demo       # serve the demo at http://localhost:5188
npm run demo:pdf   # rebuild demo/public/sample.pdf, only if you change it
```

It imports from `src/` directly, not from `dist/`, so your edits show without
building first.

---

## Contributing

Issues and pull requests are welcome at
[github.com/rrijvy/rx-pdf-viewer](https://github.com/rrijvy/rx-pdf-viewer).

## License

ISC.

## Acknowledgements

Built on [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist), currently
pinned to 6.5.438.
