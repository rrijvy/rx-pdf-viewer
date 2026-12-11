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
- [Quick start](#quick-start)
- [Step 1: the worker file](#step-1-the-worker-file)
- [Step 2: the styles](#step-2-the-styles)
- [Choosing an API](#choosing-an-api)
- [The slot API](#the-slot-api)
  - [`RxPdfViewer` props](#rxpdfviewer-props)
  - [Slot reference](#slot-reference)
  - [Rendering into a node outside React](#rendering-into-a-node-outside-react)
  - [`useRxPdf`](#userxpdf)
- [Framework setup](#framework-setup)
- [Recipes](#recipes)
- [Continuous scrolling](#continuous-scrolling)
- [The 1.0.x API](#the-10x-api)
- [TypeScript](#typescript)
- [Troubleshooting](#troubleshooting)
- [Testing your own app](#testing-your-own-app)
- [Developing this library](#developing-this-library)

---

## Requirements

| | |
| --- | --- |
| React | 18 or newer |
| react-dom | 18 or newer (used for the portal escape hatch) |
| Bundler | Anything that handles Cascading Style Sheets (CSS) imports — Vite, webpack, Next.js, Parcel |
| pdf.js | 3.11.174, installed for you as a dependency |

React and react-dom are **peer dependencies**, so your app supplies them. You
almost certainly have both already.

---

## Quick start

```tsx
import { RxPdfViewer } from "rx-pdf-viewer";
import "rx-pdf-viewer/dist/index.css";

export default function Reader() {
  return (
    <RxPdfViewer workerSrc="/pdf.worker.min.js" documentSrc="/sample.pdf">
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
cp node_modules/pdfjs-dist/build/pdf.worker.min.js public/
```

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.js" documentSrc="/sample.pdf">
```

To stop it going stale when pdf.js is upgraded, do the copy in a script instead
of by hand:

```json
{
  "scripts": {
    "postinstall": "cp node_modules/pdfjs-dist/build/pdf.worker.min.js public/"
  }
}
```

On Windows, use `copy node_modules\\pdfjs-dist\\build\\pdf.worker.min.js public\\`.

### Option B — let your bundler produce the URL

Vite and webpack 5 both understand this, and the version can never drift from
your installed pdf.js:

```tsx
import workerSrc from "pdfjs-dist/build/pdf.worker.min.js?url"; // Vite

<RxPdfViewer workerSrc={workerSrc} documentSrc="/sample.pdf">
```

```tsx
// webpack 5
const workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.js", import.meta.url).toString();
```

### Option C — a Content Delivery Network (CDN)

Quickest to try, but it adds a third-party request and the version **must**
match the pdf.js this library ships (3.11.174):

```tsx
<RxPdfViewer
  workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
  documentSrc="/sample.pdf"
>
```

> Point `workerSrc` at `pdf.worker.min.js`, not `pdf.min.js`. They are
> different files, and the second one fails in a way that is hard to read.

---

## Step 2: the styles

The library ships one CSS file. It carries the pdf.js text-layer rules, which
are **not optional** — without them the selectable text is mispositioned over
the page instead of lining up with it.

```tsx
import "rx-pdf-viewer/dist/index.css";
```

Import it once, anywhere that runs before the viewer (your entry file is a good
place). It also provides the default look of the toolbar, buttons and thumbnail
strip. To restyle those, pass your own `className` to each slot — see
[Slot reference](#slot-reference) — and the defaults step aside.

---

## Choosing an API

| | `RxPdfViewer` (slot API) | `PdfViewer` (1.0.x) |
| --- | --- | --- |
| Layout | Yours | Fixed: toolbar on top, thumbnails left |
| Place controls anywhere | Yes | No |
| Build your own controls | Yes, via `useRxPdf` | No |
| Loading and error states | Exposed | Not exposed |
| Status | Current | Kept working, no new features |

Use `RxPdfViewer` for anything new. `PdfViewer` still works exactly as it did
and is covered by tests, so upgrading the package will not break you.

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
| `workerSrc` | `string` | — | **Required.** URL of `pdf.worker.min.js`. |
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
import workerSrc from "pdfjs-dist/build/pdf.worker.min.js?url";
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
    <RxPdfViewer workerSrc="/pdf.worker.min.js" documentSrc={url}>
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

Put `pdf.worker.min.js` in `public/`, which is where `/pdf.worker.min.js`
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
        <RxPdfViewer workerSrc="/pdf.worker.min.js" documentSrc={buffer}>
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

<PdfViewerScroll workerSrc="/pdf.worker.min.js" documentSrc="/report.pdf" scale={1.2} />;
```

| Prop | Type | Default |
| --- | --- | --- |
| `workerSrc` | `string` | — |
| `documentSrc` | `string \| URL \| ArrayBuffer` | — |
| `scale` | `number` | `1` |

It renders **every page up front**, so a long document costs a lot of memory.
For a hundred-page file, prefer `RxPdfViewer` with a single `Page`.

---

## The 1.0.x API

Still exported, still tested, no changes needed:

```tsx
import { PdfViewer } from "rx-pdf-viewer";

<PdfViewer workerSrc="/pdf.worker.min.js" documentSrc="/sample.pdf" />;
```

It renders a fixed layout: toolbar across the top, thumbnails down the left,
page in the middle. `PdfControl`, `PdfPageViewer` and `useRxPdfViewer` are also
still exported.

> Earlier versions of this README documented a `fileUrl` prop. That was wrong —
> the prop has always been `documentSrc`.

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
  PdfViewerProps,
} from "rx-pdf-viewer";
```

`RxPdfContextValue` is what `useRxPdf()` returns, which is handy when passing
viewer state into a function of your own.

---

## Troubleshooting

| What you see | Usual cause |
| --- | --- |
| Blank area, console mentions the worker | `workerSrc` is wrong, or points at `pdf.min.js` instead of `pdf.worker.min.js` |
| Page renders, but selecting text highlights the wrong place | `rx-pdf-viewer/dist/index.css` was never imported |
| `useRxPdf must be called inside <RxPdfViewer>` | The component calling it is not under the provider — check it is a child, not a sibling |
| `window is not defined` / `document is not defined` | Server-side rendering. See [Next.js](#nextjs-app-router) |
| Text from the previous page lingers | A bug in `PdfViewer` on 1.0.39 and earlier. `RxPdfViewer` clears the text layer on every render |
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

Tests use vitest with jsdom and Testing Library. pdf.js is replaced by a stub
in `src/test/pdfMock.ts` that records what the library asked it to render, so
the assertions are about behaviour rather than pixels.

---

## Contributing

Issues and pull requests are welcome at
[github.com/rrijvy/rx-pdf-viewer](https://github.com/rrijvy/rx-pdf-viewer).

## License

ISC.

## Acknowledgements

Built on [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist), currently
pinned to 3.11.174.
