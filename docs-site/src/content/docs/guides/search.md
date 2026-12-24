---
title: Search
description: Find text in the whole document and highlight it.
---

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
