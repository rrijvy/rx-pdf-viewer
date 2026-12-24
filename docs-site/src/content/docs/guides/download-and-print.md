---
title: Download and print
description: Save the original file or print it.
---

Place the two buttons where you want them:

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
