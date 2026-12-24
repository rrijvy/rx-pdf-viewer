---
title: Getting started
description: Install the viewer, set up its worker and styles, and show a PDF.
---

Install the package, make one file available to the browser, import the styles, and the viewer is ready.

## Install

:::note
Version 2.0, which these pages describe, is not on npm yet. This command still installs 1.x.
:::

```bash
npm install rx-pdf-viewer
```

| Needs | Version |
| --- | --- |
| React | 18.3.1 or newer |
| react-dom | 18.3.1 or newer |
| Bundler | One that handles ES modules and Cascading Style Sheets (CSS) imports — Vite, webpack 5, Next.js, Parcel |
| pdf.js | 6.5.438 or a newer 6.x, installed for you as a dependency |

This package is **ES modules only**, because pdf.js 6 is. There is no CommonJS
(`require`) build. Every current bundler handles this; a plain `require()` from
Node does not.

React and react-dom are **peer dependencies**, so your app supplies them. You
almost certainly have both already.

## The worker file

pdf.js does its parsing in a Web Worker, which is a separate script the browser
loads by URL at runtime. The library cannot guess that URL, so you pass it as
`workerSrc`. The file must be reachable over Hypertext Transfer Protocol (HTTP)
from your app.

Pick one of these three ways.

### Option A: copy it into your public folder (recommended)

Most reliable, and keeps working offline.

```bash
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/
```

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/sample.pdf">
```

To stop it going stale when pdf.js is upgraded, do the copy in a script instead
of by hand:

```json
{
  "scripts": {
    "postinstall": "cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/"
  }
}
```

In a Windows command prompt, `cp` does not exist. Use `copy` with backslashes, which
become `\\` inside `package.json`.

### Option B: let your bundler produce the URL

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

### Option C: a Content Delivery Network (CDN)

Quickest to try, but it adds a third-party request and the version **must**
match the pdf.js in your project. `npm ls pdfjs-dist` shows it. For 6.5.438:

```tsx
<RxPdfViewer
  workerSrc="https://unpkg.com/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs"
  documentSrc="/sample.pdf"
>
```

:::caution
Point `workerSrc` at `pdf.worker.min.mjs`, not `pdf.min.mjs`. They are
different files, and the second one fails in a way that is hard to read.
:::

## The styles

```tsx
import "rx-pdf-viewer/dist/index.css";
```

Import it once, anywhere that runs before the viewer; your entry file is a good
place.

It holds the library's own look — the toolbar, the buttons, the thumbnail strip —
and the rules that position the selectable text over the page. You do not need
pdf.js's own `pdf_viewer.css`, unless your app uses pdf.js's own viewer parts.

If text selection highlights the wrong place, this import is almost always what is missing.

## Your first viewer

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

`Pages` fills the element around it, so give that element a height, as the example does with `90vh`.

If you see a blank box, check the worker file and the styles first, then
[Troubleshooting](/rx-pdf-viewer/help/troubleshooting/).

## Next steps

- Put the parts where you want them: [Arrange the parts](/rx-pdf-viewer/guides/layout/).
- Change the look: [Colours and styles](/rx-pdf-viewer/guides/styling/).
- Copy a working viewer: [Basic example](/rx-pdf-viewer/examples/basic/).
