# rx-pdf-viewer

A lightweight PDF viewer for React, built on [pdf.js](https://mozilla.github.io/pdf.js/).
It renders pages to a canvas and lays a real text layer on top, so text stays
selectable. Search covers the whole document.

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
- [Scroll view and paged view](#scroll-view-and-paged-view)
- [Search](#search)
- [Links, outline and document properties](#links-outline-and-document-properties)
- [Download and print](#download-and-print)
- [Password-protected files](#password-protected-files)
- [Keyboard shortcuts and full screen](#keyboard-shortcuts-and-full-screen)
- [TypeScript](#typescript)
- [Troubleshooting](#troubleshooting)
- [Testing your own app](#testing-your-own-app)
- [Developing this library](#developing-this-library)
  - [The playground](#the-playground)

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

Some smaller notes:

- **The package is ES modules only**, with no CommonJS build. The previous
  `.cjs` file was never referenced by the package, so nothing used it.
- **Every class name and CSS variable starts with `rx-pdf-`** now. Names such as
  `.toolbar` and `.flex` could clash with yours. If you restyled the old names,
  rename them.
- **pdf.js's own `pdf_viewer.css` is no longer included.** If your app uses other
  pdf.js viewer parts, import that file yourself.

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
        <RxPdfViewer.Pages mode="scroll" />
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

It holds the library's own look — the toolbar, the buttons, the thumbnail strip —
and the rules that position the selectable text over the page. You do not need
pdf.js's own `pdf_viewer.css`, unless your app uses pdf.js's own viewer parts.

If text selection highlights the wrong place, this import is almost always what
is missing. To restyle the library's defaults, pass your own `className` to each
slot — see [Slot reference](#slot-reference) — and they step aside. To change only
the colours, set these on any element around the viewer:

| Variable | Colours |
| --- | --- |
| `--rx-pdf-surface` | Toolbar and thumbnail strip |
| `--rx-pdf-background` | Area behind the pages |
| `--rx-pdf-text` | Toolbar and thumbnail text |
| `--rx-pdf-field` | Page number and zoom boxes |
| `--rx-pdf-hover` | Buttons and thumbnails under the pointer |
| `--rx-pdf-accent` | Current thumbnail and keyboard focus |
| `--rx-pdf-color-scheme` | Scrollbars: `dark` or `light` |

The viewer is dark by default. Put `rx-pdf-light` on an element around it for the
light theme, or `rx-pdf-auto` to follow the reader's system. Slots that you move
elsewhere with `container` need the class around them too.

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
    <RxPdfViewer.Pages />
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
| `documentOptions` | `DocumentOptions` | — | Extra [pdf.js loading options](#extra-pdfjs-files-and-request-options), such as `cMapUrl` or `httpHeaders`. Read when a document loads; changing it alone does not reload. |
| `initialPage` | `number` | `1` | Page shown first, for every document loaded. Out-of-range values move to the nearest page. |
| `initialScale` | `number \| "width" \| "page"` | `1` | Zoom shown first. `1` is 100%. Kept within `0.25` to `5`. `"width"` and `"page"` start fitted, see [Fitting the page](#fitting-the-page). |
| `onDocumentLoad` | `(pdf: PDFDocumentProxy) => void` | — | Called once the document is ready. Gives you the raw pdf.js object for anything this library does not wrap. |
| `fileName` | `string` | — | The name to [save the file](#download-and-print) under. By default the one from the server or the address. |
| `onError` | `(error: Error, during: "load" \| "download" \| "print") => void` | — | Called if loading, saving or printing fails. |
| `onPageError` | `(error: Error, page: number) => void` | — | Called if a single page cannot be drawn. The other pages keep working. |
| `children` | `ReactNode` | — | Your layout. |

Changing `documentSrc` loads the new document, starting at `initialPage` with the
zoom unchanged, and releases the old one. Two `URL` objects with the same address
count as the same document. An `ArrayBuffer` is copied, so yours stays usable. The
previous document is also released when the provider unmounts, so the worker
does not leak.

### Extra pdf.js files and request options

Some PDFs need files that pdf.js keeps outside its main script. Without them,
some Chinese, Japanese and Korean text and some scanned images are not drawn.
Copy the folders into your public folder:

```bash
cp -r node_modules/pdfjs-dist/{cmaps,standard_fonts,wasm} public/
```

Then point to them. Each address must end with a slash:

```tsx
<RxPdfViewer
  workerSrc="/pdf.worker.min.mjs"
  documentSrc="/report.pdf"
  documentOptions={{
    cMapUrl: "/cmaps/",
    standardFontDataUrl: "/standard_fonts/",
    wasmUrl: "/wasm/",
  }}
>
```

The same prop takes request options, such as `httpHeaders` and `withCredentials`,
for files behind a login.

### Slot reference

Every slot accepts `className`, `style`, and `container`
([see below](#rendering-into-a-node-outside-react)). Buttons also accept
`title` and `children`.

**Display**

| Slot | Renders | Extra props |
| --- | --- | --- |
| `RxPdfViewer.Pages` | The document, in its own scroll area. See [scroll view and paged view](#scroll-view-and-paged-view) | `mode?: "scroll" \| "paged"` (default `"scroll"`), `twoPages?: boolean`, `coverPage?: boolean` |
| `RxPdfViewer.Page` | A single page, without a scroll area: the page canvas, its text and its links | `pageNumber?: number` — pin it to one page instead of following the current one. Useful for a side-by-side or print preview. |
| `RxPdfViewer.Thumbnails` | A clickable preview per page; clicking jumps to it | `scale?: number` (default `0.18`), `hidePageNumbers?: boolean` |
| `RxPdfViewer.Outline` | The table of contents that some files have | |
| `RxPdfViewer.DocumentProperties` | File name and size, title, author, dates, page size and so on, as a list | |
| `RxPdfViewer.PasswordForm` | Asks for the password of a [protected file](#password-protected-files), and is not there otherwise | |
| `RxPdfViewer.Frame` | An optional element around your layout. See [keyboard shortcuts and full screen](#keyboard-shortcuts-and-full-screen) | `shortcuts?: boolean`, `autoFocus?: boolean` (both default `false`), `children` |

**Grouped controls**

| Slot | Contains |
| --- | --- |
| `RxPdfViewer.Toolbar` | `PageControls` + `ZoomControls`. Pass `children` to supply your own arrangement instead. |
| `RxPdfViewer.PageControls` | Previous, page box, `/`, total, next |
| `RxPdfViewer.ZoomControls` | Zoom out, zoom box, zoom in |

**Individual controls**

| Slot | Renders | Notes |
| --- | --- | --- |
| `RxPdfViewer.PreviousPageButton` | A button | Disabled on page 1 |
| `RxPdfViewer.NextPageButton` | A button | Disabled on the last page |
| `RxPdfViewer.PageInput` | A number box | Commits on Enter or blur; an out-of-range value is rejected and the old one restored |
| `RxPdfViewer.PageCount` | The total, as text | |
| `RxPdfViewer.ZoomInButton` | A button | Disabled at 500% |
| `RxPdfViewer.ZoomOutButton` | A button | Disabled at 25% |
| `RxPdfViewer.FitButton` | A button | Switches between fit to page and fit to width. Needs `Pages` |
| `RxPdfViewer.ZoomInput` | A box with the zoom, to type in | Commits on Enter or blur. Values out of range move to the nearest allowed zoom |
| `RxPdfViewer.ZoomLevel` | The zoom as plain text, e.g. `150%` | |
| `RxPdfViewer.RotateButton` | A button | `direction?: "left" \| "right"` (default `"right"`) |
| `RxPdfViewer.FullScreenButton` | A button | Needs a `Frame`. Disabled where the browser has no full screen, such as on an iPhone |
| `RxPdfViewer.DownloadButton` | A button | Saves the original file |
| `RxPdfViewer.PrintButton` | A button | Shows its progress in percent while it prepares the pages. Pressing it then cancels |

**Search.** See [Search](#search).

| Slot | Renders | Notes |
| --- | --- | --- |
| `RxPdfViewer.SearchBar` | All the parts below except `SearchButton`, while the search is open | Pass `children` to supply your own arrangement |
| `RxPdfViewer.SearchButton` | A button | Opens and closes the search |
| `RxPdfViewer.SearchInput` | The search box | `placeholder?: string`, `autoFocus?: boolean`. Enter and Shift + Enter go to the next and previous match, Esc closes |
| `RxPdfViewer.MatchCount` | The current match and the total, e.g. `2/14` | Announced by screen readers |
| `RxPdfViewer.PreviousMatchButton` / `NextMatchButton` | A button | Continues at the other end of the document |
| `RxPdfViewer.MatchCaseButton` | An on/off button | Off by default |
| `RxPdfViewer.WholeWordButton` | An on/off button | Off by default |
| `RxPdfViewer.HighlightAllButton` | An on/off button | On by default. When off, only the current match is highlighted |
| `RxPdfViewer.CloseSearchButton` | A button | |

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
| `fit` | `"width" \| "page" \| undefined` | Set while the zoom follows the size of `Pages` |
| `rotation` | `number` | Degrees turned clockwise: `0`, `90`, `180` or `270` |
| `isFullScreen` | `boolean` | True while the `Frame` fills the screen |
| `canFullScreen` | `boolean` | False without a `Frame`, or without browser support |
| `search` | `SearchState` | `query`, `matchCase`, `wholeWord`, `highlightAll`, `isOpen`, `isSearching`, `totalMatches` and `currentMatch` (from 1, or `0` for none) |
| `outline` | `OutlineItem[] \| undefined` | The table of contents. Empty when the file has none |
| `printProgress` | `number \| undefined` | From `0` to `1` while the pages are being prepared for printing |
| `passwordRequest` | `"needed" \| "wrong" \| undefined` | Set while a protected file waits for its password |
| `isLoading` | `boolean` | True until the document loads or fails, also while it waits for a password |
| `error` | `Error \| undefined` | Set if loading failed |
| `canGoNext` / `canGoPrevious` | `boolean` | False at the ends |
| `canZoomIn` / `canZoomOut` | `boolean` | False at the limits |

**Actions**

| Action | Signature | Notes |
| --- | --- | --- |
| `goToPage` | `(page: number) => void` | Also scrolls there in scroll view. Ignored if out of range |
| `goToDestination` | `(destination: Destination) => Promise<void>` | Goes to a place in the document, such as an outline item's `dest` or a name the file defines. Does nothing if it does not exist |
| `nextPage` / `previousPage` | `() => void` | Ignored at the ends. With `twoPages`, they move by a pair |
| `zoomIn` / `zoomOut` | `() => void` | To the next step: 25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300, 400, 500% |
| `setScale` | `(scale: number) => void` | Any value from `0.25` to `5` |
| `setFit` | `(fit: "width" \| "page") => void` | Needs `Pages`. Any other zoom action ends it |
| `resetScale` | `() => void` | Back to `1` |
| `setRotation` | `(degrees: number) => void` | Turns every page and thumbnail. Rounded to a quarter turn |
| `rotateLeft` / `rotateRight` | `() => void` | A quarter turn |
| `toggleFullScreen` | `() => void` | Needs a `Frame`. Browsers only allow it in response to a click or a key |
| `openSearch` / `closeSearch` | `() => void` | Opening also moves the focus to the search box. Closing removes the highlights and keeps the query |
| `setSearch` | `(changes: Partial<SearchOptions>) => void` | Changes `query`, `matchCase`, `wholeWord` or `highlightAll`. A `query` also opens the search |
| `nextMatch` / `previousMatch` | `() => void` | Continues at the other end of the document |
| `download` | `() => Promise<void>` | Saves the original file |
| `print` / `cancelPrint` | `() => Promise<void>` / `() => void` | Prepares every page, then opens the browser's print window |
| `submitPassword` | `(password: string) => void` | Answers a `passwordRequest` |

Every action keeps a stable identity across renders, so it is safe in a
dependency array. They also work while a page is still drawing: a new zoom cancels
the old drawing, and several quick steps all count.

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

The playground has a [zoom slider and a page list](playground/src/examples/custom-components)
made the same way.

### Read the document's own metadata

`DocumentProperties` shows it ready-made. For your own use, `onDocumentLoad` hands you
the pdf.js document, so anything this library does not wrap is still available:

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

---

## Scroll view and paged view

`RxPdfViewer.Pages` shows the document in one of two ways:

- `mode="scroll"` stacks every page. The current page follows as the reader
  scrolls, and `goToPage` scrolls to a page.
- `mode="paged"` shows only the current page.

Both share the page, zoom and rotation, so you can switch at any time and the
reader stays on the same page:

```tsx
function Reader() {
  const [mode, setMode] = useState<PagesMode>("scroll");

  return (
    <RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/report.pdf">
      <button onClick={() => setMode(mode === "scroll" ? "paged" : "scroll")}>Change view</button>
      <div style={{ display: "flex", height: "90vh" }}>
        {mode === "paged" && <RxPdfViewer.Thumbnails />}
        <RxPdfViewer.Pages mode={mode} />
      </div>
    </RxPdfViewer>
  );
}
```

`Pages` fills the element around it, so **that element needs a height**.

### Two pages side by side

Add `twoPages` in either view. `coverPage` leaves the first page alone, so that the
others pair up as in a book:

```tsx
<RxPdfViewer.Pages mode="paged" twoPages coverPage />
```

The next and previous buttons then move by a pair, and fitting fits the pair.

### Fitting the page

`setFit("width")` makes the widest page fill the width, and `setFit("page")` makes
whole pages visible. The zoom then follows when the window or a sidebar changes
size, until the reader zooms. `FitButton` switches between the two, and
`initialScale="width"` starts that way, which suits phones.

In scroll view every page keeps the same zoom, so one very large page makes the
others smaller. Paged view fits each page by itself.

Fitting measures `Pages`, so it does nothing in a layout that only uses `Page`.

### Long documents

Long documents are fine. Only the pages near the screen are drawn, and the rest
keep their space, so the scrollbar stays right. For the same reason, "select all"
and the browser's own find only reach the pages that are drawn. Use the
[search](#search) below instead.

---

## Search

`SearchBar` finds text in the whole document, including pages that are not drawn,
and brings each match on screen in both views:

```tsx
<RxPdfViewer.Frame shortcuts>
  <RxPdfViewer.SearchButton />
  <RxPdfViewer.SearchBar />
  <RxPdfViewer.Pages />
</RxPdfViewer.Frame>
```

It appears when the reader opens it, and closes when another document loads. With
`shortcuts` on, Ctrl + F opens it. Without a `SearchBar` or `SearchInput` on the page,
Ctrl + F stays with the browser.

To search from your own code, for example to open a file at a word:

```tsx
const { setSearch, isLoading } = useRxPdf();

useEffect(() => {
  if (!isLoading) setSearch({ query: "invoice" });
}, [isLoading, setSearch]);
```

The search ignores accents, and treats curly and straight quotes as the same. It
finds words and phrases that continue on the next line, but not on the next page.
Scanned pages are pictures and have no text to find.

Change the highlight colours with `--rx-pdf-match` and `--rx-pdf-match-current`.
Light colours work best, because the text shows through them.

---

## Links, outline and document properties

Links work without any setup. A link inside the document goes to its exact place on
the page and keeps the reader's zoom. A web link opens in a new tab. Addresses that
are not safe, such as scripts, are left out.

Place `Outline` where you want the table of contents, for example as a second tab in
your sidebar. `useRxPdf().outline` tells you whether there is one:

```tsx
const { outline } = useRxPdf();

{outline?.length ? <RxPdfViewer.Outline /> : <RxPdfViewer.Thumbnails />}
```

`DocumentProperties` is a plain list, so you decide whether it goes in a dialog, a
panel or a page of its own.

---

## Download and print

```tsx
<RxPdfViewer fileName="Invoice 1042.pdf" onError={(error, during) => report(during, error)} {...rest}>
  <RxPdfViewer.DownloadButton />
  <RxPdfViewer.PrintButton />
  <RxPdfViewer.Pages />
</RxPdfViewer>
```

Downloading saves the original file. Its name is `fileName`, else the one from the
server, else the end of the address, else `document.pdf`.

Printing prints the document and not your page around it. Every page is first drawn
at 150 dots per inch, on paper of its own size, without the reader's rotation. That takes a
while for a long document, so the button shows the progress and can cancel. Drawn pages are
pictures: for the sharpest print, readers can download the file and print it from there.

A failure goes to `onError` and leaves the document open.

---

## Password-protected files

Place a `PasswordForm`. It appears only while a protected file waits for its password,
and says when the password was wrong:

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/protected.pdf">
  <RxPdfViewer.PasswordForm />
  <RxPdfViewer.Pages />
</RxPdfViewer>
```

It must be in your layout when the file starts loading. Without it, a protected file
fails with an error whose `name` is `PasswordException`. If you already know the
password, pass it as `documentOptions={{ password }}` instead.

For a form of your own, keep `PasswordForm` out of sight with `style` and use
`passwordRequest` and `submitPassword` from [`useRxPdf`](#userxpdf).

---

## Keyboard shortcuts and full screen

`RxPdfViewer` renders no element of its own, so these two need one. Put a `Frame`
around the part of your layout that belongs to the viewer:

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/report.pdf">
  <RxPdfViewer.Frame shortcuts className="reader">
    <RxPdfViewer.Toolbar />
    <RxPdfViewer.FullScreenButton />
    <RxPdfViewer.Pages />
  </RxPdfViewer.Frame>
</RxPdfViewer>
```

`FullScreenButton` shows everything inside the `Frame` on the whole screen. Controls
that `container` moves elsewhere are not shown there.

`shortcuts` turns on these keys. On a Mac, use Cmd instead of Ctrl.

| Keys | Action |
| --- | --- |
| Ctrl + `+` / `-` / `0` | Zoom in / out / back to 100% |
| Ctrl + wheel, or a trackpad pinch | Zoom around the pointer |
| Ctrl + `\` | Switch between fit to page and fit to width |
| Ctrl + `[` / `]` | Rotate left / right |
| Left / Right | Previous / next page, or sideways scroll when the page is wider than the screen |
| Up / Down / Space / Page Up / Page Down | Scroll |
| Home / End | First / last page |
| F | Full screen. Esc leaves it |
| Ctrl + F | Find, when there is a [search](#search) box. Esc closes it |
| Ctrl + S / Ctrl + P | Download / print, when there is a [button](#download-and-print) for it |

They are off by default because they replace the browser's own. The keys work after
the reader clicks or tabs into the frame, and stop when they move elsewhere on the
page. Apart from Ctrl + F, S and P, they never act while someone types in a field, or when your app has already
called `preventDefault()` on the key. If the viewer is the whole page, add
`autoFocus` so that the keys work before the first click.

For keys of your own, listen in your app and call the actions from
[`useRxPdf`](#userxpdf).

---

## TypeScript

The package ships its own types; nothing extra to install. The useful ones:

```ts
import type {
  RxPdfViewerProps,
  DocumentOptions,
  RxPdfContextValue,
  SlotProps,
  PageSlotProps,
  ThumbnailsSlotProps,
  ButtonSlotProps,
  PagesSlotProps,
  PagesMode,
  FitMode,
  FrameSlotProps,
  RotateButtonSlotProps,
  SearchOptions,
  SearchState,
  SearchBarSlotProps,
  SearchInputSlotProps,
  Destination,
  OutlineItem,
  ViewerTask,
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
| Some Chinese, Japanese or Korean text, or a scanned image, is missing | pdf.js needs extra files. See [extra pdf.js files](#extra-pdfjs-files-and-request-options) |
| `PasswordException` | The file is protected. Add a [`PasswordForm`](#password-protected-files) |
| `Pages` is empty or very short | It fills the element around it. Give that element a height |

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
so check it in the playground below before publishing.

### The playground

`playground/` is a small React 19 app made with `npm create vite@latest`. It uses
the library as your app would, through [examples you can copy](playground/README.md):

- **Basic**: the ready-made toolbar and pages.
- **Custom components**: your own zoom and page controls, look and colours.
- **Full viewer**: every feature, in a layout like Chrome's PDF viewer. Its samples cover
  long, mixed-size, rotated, Chinese, scanned, password-protected and broken files, and one
  with links and an outline. It can open your own files too.

```bash
npm --prefix playground install   # once
npm run playground                # http://localhost:5173
```

It imports from `src/` directly, not from `dist/`, so your edits show without
building first. `playground/scripts/prepare.mjs` writes the samples each time it
starts.

---

## Contributing

Issues and pull requests are welcome at
[github.com/rrijvy/rx-pdf-viewer](https://github.com/rrijvy/rx-pdf-viewer).

## License

ISC.

## Acknowledgements

Built on [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist), currently
pinned to 6.5.438.
