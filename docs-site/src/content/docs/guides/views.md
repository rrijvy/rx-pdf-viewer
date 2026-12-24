---
title: Scroll and paged views
description: Show the whole document or one page at a time, side by side, and fitted to the space.
---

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

## Two pages side by side

Add `twoPages` in either view. `coverPage` leaves the first page alone, so that the
others pair up as in a book:

```tsx
<RxPdfViewer.Pages mode="paged" twoPages coverPage />
```

The next and previous buttons then move by a pair, and fitting fits the pair.

## Fitting the page

`setFit("width")` makes the widest page fill the width, and `setFit("page")` makes
whole pages visible. The zoom then follows when the window or a sidebar changes
size, until the reader zooms. `FitButton` switches between the two, and
`initialScale="width"` starts that way, which suits phones.

In scroll view every page keeps the same zoom, so one very large page makes the
others smaller. Paged view fits each page by itself.

Fitting measures `Pages`, so it does nothing in a layout that only uses `Page`.

## Long documents

Long documents are fine. Only the pages near the screen are drawn, and the rest
keep their space, so the scrollbar stays right. For the same reason, "select all"
and the browser's own find only reach the pages that are drawn. Use the
[search](/rx-pdf-viewer/guides/search/) instead.
