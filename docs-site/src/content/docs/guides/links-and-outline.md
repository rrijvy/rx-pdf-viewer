---
title: Links, outline and properties
description: Links, the table of contents and the document properties.
---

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
