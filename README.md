# rx-pdf-viewer

`rx-pdf-viewer` is a lightweight PDF viewer for React that allows text selection if available. It leverages the `pdfjs-dist` library under the hood to render PDFs.

## Features

- Render PDFs in your React applications.
- Supports text selection.
- Simple and easy to use.
- A slot API, so your app decides where every control goes.
- A continuous scrolling viewer.

## Installation

You can install `rx-pdf-viewer` via npm:

```bash
npm install rx-pdf-viewer
```

## Usage

To use `rx-pdf-viewer` in your React project, you need to import the `PdfViewer` component and provide a worker source and the URL of the PDF file you want to display.

```bash
import React from 'react';
import { PdfViewer } from 'rx-pdf-viewer';

function App() {
  return (
    <div className="App">
      <PdfViewer workerSrc={`${window.location.origin}/pdf.worker.min.js`} documentSrc="path/to/your/file.pdf" />
    </div>
  );
}

export default App;
```

## Props

The `PdfViewer` component requires the following props:

`workerSrc`: A string representing the URL to the PDF.js worker script. This must be provided.
`documentSrc`: The PDF to display — a URL string, a `URL`, or an `ArrayBuffer`.

## Example

Ensure you have the `pdf.worker.min.js` file available in your public directory or a location accessible via the URL you provide to `workerSrc`.

Here is an example of how you might set this up:

- Download the `pdf.worker.min.js` file from the `pdfjs-dist` repository or include it from a CDN.
- Place the `pdf.worker.min.js` file in your public directory.
- Provide the correct path to the workerSrc prop.

#### Download pdf.worker.min.js

You can download the `pdf.worker.min.js` file from the pdfjs-dist repository:

#### Using pdf.worker.min.js from a CDN

Alternatively, you can use a CDN to load the worker script:

```bash
<PdfViewer workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" documentSrc="path/to/your/file.pdf" />
```

#### If you want the toolbar working properly. You must import css file

```bash
import "rx-pdf-viewer/dist/index.css";
```

## Slot API (recommended)

`PdfViewer` renders its own fixed layout. If you want the controls in *your*
layout instead, use `RxPdfViewer`. It loads the document and owns all the
state, but renders nothing except its children — you place each piece wherever
you like, and the library still manages all of them.

```tsx
import { RxPdfViewer } from "rx-pdf-viewer";
import "rx-pdf-viewer/dist/index.css";

function App() {
  return (
    <RxPdfViewer workerSrc={`${window.location.origin}/pdf.worker.min.js`} documentSrc="/file.pdf">
      <MyAppHeader>
        <RxPdfViewer.PageControls />
        <RxPdfViewer.ZoomControls />
      </MyAppHeader>

      <MySidebar>
        <RxPdfViewer.Thumbnails />
      </MySidebar>

      <main>
        <RxPdfViewer.Page />
      </main>
    </RxPdfViewer>
  );
}
```

### Available slots

| Slot | What it is |
| --- | --- |
| `RxPdfViewer.Page` | The page canvas plus its selectable text layer |
| `RxPdfViewer.Thumbnails` | Clickable page previews |
| `RxPdfViewer.Toolbar` | Page controls and zoom controls in one bar |
| `RxPdfViewer.PageControls` | Previous / page box / total / next |
| `RxPdfViewer.PreviousPageButton` | One button |
| `RxPdfViewer.NextPageButton` | One button |
| `RxPdfViewer.PageInput` | The page number box |
| `RxPdfViewer.PageCount` | Total page count, as text |
| `RxPdfViewer.ZoomControls` | Minus / level / plus |
| `RxPdfViewer.ZoomInButton` | One button |
| `RxPdfViewer.ZoomOutButton` | One button |
| `RxPdfViewer.ZoomLevel` | Current zoom, as text |

Every slot takes `className` and `style`, so you can restyle it. The buttons
also take `children` to replace the default icon, and `title` for the tooltip.

### Rendering into a node outside React

If your target element is not part of your React tree — a legacy toolbar, a
third-party shell — pass it as `container` and the slot is portalled into it:

```tsx
<RxPdfViewer.Toolbar container={document.getElementById("legacy-toolbar")} />
```

### Building your own controls

`useRxPdf` gives you the same state and actions the slots use, so you can skip
the supplied controls entirely. It must be called inside `<RxPdfViewer>`.

```tsx
import { useRxPdf } from "rx-pdf-viewer";

function MyPager() {
  const { currentPage, totalPages, nextPage, canGoNext } = useRxPdf();
  return (
    <button onClick={nextPage} disabled={!canGoNext}>
      Page {currentPage} of {totalPages} — next
    </button>
  );
}
```

It returns `pdf`, `totalPages`, `currentPage`, `scale`, `isRendering`,
`isLoading`, `error`, `canGoNext`, `canGoPrevious`, `canZoomIn`, `canZoomOut`,
`goToPage`, `nextPage`, `previousPage`, `zoomIn`, `zoomOut`, `setScale` and
`resetScale`.

### `RxPdfViewer` props

`workerSrc`: URL to the pdf.js worker script. Required.
`documentSrc`: The PDF — a URL string, a `URL`, or an `ArrayBuffer`. Required.
`initialPage`: Page shown first. Defaults to `1`.
`initialScale`: Zoom shown first. Defaults to `1`.
`onDocumentLoad`: Called with the loaded pdf.js document.
`onError`: Called if loading fails.

## Continuous scrolling

`PdfViewerScroll` lays every page out in one scrollable column, each with its
own text layer.

```tsx
import { PdfViewerScroll } from "rx-pdf-viewer";

<PdfViewerScroll workerSrc={worker} documentSrc="/file.pdf" scale={1.2} />;
```

## Contributing

Contributions are welcome! Please open an issue or submit a pull request if you have any improvements or bug fixes.

## License

No license bro!

## Acknowledgements

This project uses the `pdfjs-dist` library for rendering PDF documents. Right now it uses 3.11.174.
