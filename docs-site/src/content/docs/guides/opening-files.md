---
title: Opening files
description: Open files from an address or from the reader, and load the extra files some PDFs need.
---

`documentSrc` takes the address of a PDF or its contents.

## A file the reader picks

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

## Changing the document

Changing `documentSrc` loads the new document, starting at `initialPage` with the
zoom unchanged, and releases the old one. Two `URL` objects with the same address
count as the same document. An `ArrayBuffer` is copied, so yours stays usable. The
previous document is also released when the provider unmounts, so the worker
does not leak.

## Extra pdf.js files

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

## Files behind a login

`documentOptions` also takes request options, such as `httpHeaders` and `withCredentials`,
for files behind a login.

## The raw pdf.js document

`onDocumentLoad` hands you the pdf.js document, so anything this library does not wrap is
still available. This reads the document's title, author and other details, which
`RxPdfViewer.DocumentProperties` can also show for you:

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
