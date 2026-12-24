---
title: Framework setup
description: Use the viewer with Vite, Next.js and webpack.
---

The viewer needs its [worker file](/rx-pdf-viewer/guides/getting-started/#the-worker-file) and its styles. This is how to
set them up in each tool.

## Vite

Let Vite produce the address of the worker:

```tsx
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "rx-pdf-viewer/dist/index.css";
```

## Next.js (App Router)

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
all. Next.js allows `ssr: false` only in a client component, so this file needs
`"use client"` too:

```tsx
// app/reader/page.tsx
"use client";

import dynamic from "next/dynamic";

const PdfReader = dynamic(() => import("./pdf-reader"), { ssr: false });

export default function Page() {
  return <PdfReader url="/sample.pdf" />;
}
```

Put `pdf.worker.min.mjs` in `public/`, which is where `/pdf.worker.min.mjs`
resolves to.

## Next.js (Pages Router)

The same, with `dynamic(..., { ssr: false })` and no `"use client"` needed.

## Create React App and webpack

Copy the worker into `public/` and import the CSS in `src/index.js`.
