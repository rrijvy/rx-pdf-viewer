---
title: Your own controls
description: Build your own page, zoom and status components with useRxPdf.
---

`useRxPdf` gives you the same state and actions the slots use, so you can build controls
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

[`useRxPdf`](/rx-pdf-viewer/reference/use-rx-pdf/) in the reference lists everything it gives you.

## A zoom dropdown

```tsx
function ZoomPicker() {
  const { scale, setScale } = useRxPdf();
  const values = [0.5, 1, 1.5, 2, 3];

  return (
    <select value={scale} onChange={(event) => setScale(Number(event.target.value))}>
      {!values.includes(scale) && <option value={scale}>{Math.round(scale * 100)}%</option>}
      {values.map((value) => (
        <option key={value} value={value}>{value * 100}%</option>
      ))}
    </select>
  );
}
```

The first `<option>` shows the zoom when it is not in the list, for example after the reader zooms with
the keyboard or fits the page.

## A loading and error state

```tsx
function Status() {
  const { isLoading, error, totalPages } = useRxPdf();

  if (isLoading) return <p>Loading…</p>;
  if (error) return <p role="alert">Could not open this file: {error.message}</p>;
  return <p>{totalPages} pages</p>;
}
```

## See it running

The [custom components example](/rx-pdf-viewer/examples/custom-components/) has a zoom slider and a page list
made this way.
