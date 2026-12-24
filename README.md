# rx-pdf-viewer

A PDF viewer for React, built on [pdf.js](https://mozilla.github.io/pdf.js/), that you
arrange and style yourself. The library manages the document, the pages and the controls.
Your app decides where each one goes and how it looks.

**[Documentation](https://rrijvy.github.io/rx-pdf-viewer/)** ·
**[Examples](https://rrijvy.github.io/rx-pdf-viewer/examples/basic/)** ·
**[Upgrading from 1.x](https://rrijvy.github.io/rx-pdf-viewer/help/upgrading/)**

- Scroll and paged views, one or two pages at a time
- Selectable text, and search in the whole document
- Links, outline, thumbnails, rotation, full screen and keyboard shortcuts
- Download, print and password-protected files
- Ready-made controls, or your own with the `useRxPdf` hook

## Quick start

It needs React 18.3.1 or newer, and a bundler that handles ES modules.

```bash
npm install rx-pdf-viewer
```

pdf.js works in a separate file, the worker. Copy it to where your app can load it:

```bash
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/
```

Then show a PDF:

```tsx
import { RxPdfViewer } from "rx-pdf-viewer";
import "rx-pdf-viewer/dist/index.css";

export default function Reader() {
  return (
    <RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/sample.pdf">
      <RxPdfViewer.Toolbar />
      <div style={{ display: "flex", height: "90vh" }}>
        <RxPdfViewer.Thumbnails />
        <RxPdfViewer.Pages />
      </div>
    </RxPdfViewer>
  );
}
```

If the box stays blank, see [Troubleshooting](https://rrijvy.github.io/rx-pdf-viewer/help/troubleshooting/). For Next.js
and other tools, see [Framework setup](https://rrijvy.github.io/rx-pdf-viewer/guides/frameworks/).

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to run
the tests, the playground and the documentation.

## License

ISC. Built on [pdfjs-dist](https://www.npmjs.com/package/pdfjs-dist).
