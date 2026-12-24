---
title: useRxPdf
description: The state and actions you can use in your own components.
---

`useRxPdf` works in any component inside `RxPdfViewer`. [Your own controls](/rx-pdf-viewer/guides/custom-controls/)
shows how to use it.

## State

| Field | Type | Meaning |
| --- | --- | --- |
| `pdf` | `PDFDocumentProxy \| undefined` | The raw pdf.js document, once loaded |
| `totalPages` | `number` | `0` until the document loads |
| `currentPage` | `number` | 1-based |
| `scale` | `number` | `1` is 100% |
| `fit` | `"width" \| "page" \| undefined` | Set while the zoom follows the size of `Pages` |
| `rotation` | `number` | Degrees turned clockwise: `0`, `90`, `180` or `270` |
| `isFullScreen` | `boolean` | True while the `Frame` fills the screen |
| `canFullScreen` | `boolean` | False without a `Frame`, or without browser support |
| `search` | `SearchState` | `query`, `matchCase`, `wholeWord`, `highlightAll`, `isOpen`, `isSearching`, `totalMatches` and `currentMatch` (from 1, or `0` for none) |
| `outline` | `OutlineItem[] \| undefined` | The table of contents. Empty when the file has none |
| `printProgress` | `number \| undefined` | From `0` to `1` while the pages are being prepared for printing |
| `passwordRequest` | `"needed" \| "wrong" \| undefined` | Set while a protected file waits for its password |
| `isLoading` | `boolean` | True until the document loads or fails, also while it waits for a password |
| `error` | `Error \| undefined` | Set if loading failed |
| `canGoNext` / `canGoPrevious` | `boolean` | False at the ends |
| `canZoomIn` / `canZoomOut` | `boolean` | False at the limits |

## Actions

| Action | Signature | Notes |
| --- | --- | --- |
| `goToPage` | `(page: number) => void` | Also scrolls there in scroll view. Ignored if out of range |
| `goToDestination` | `(destination: Destination) => Promise<void>` | Goes to a place in the document, such as an outline item's `dest` or a name the file defines. Does nothing if it does not exist |
| `nextPage` / `previousPage` | `() => void` | Ignored at the ends. With `twoPages`, they move by a pair |
| `zoomIn` / `zoomOut` | `() => void` | To the next step: 25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300, 400, 500% |
| `setScale` | `(scale: number) => void` | Any value from `0.25` to `5` |
| `setFit` | `(fit: "width" \| "page") => void` | Needs `Pages`. Any other zoom action ends it |
| `resetScale` | `() => void` | Back to `1` |
| `setRotation` | `(degrees: number) => void` | Turns every page and thumbnail. Rounded to a quarter turn |
| `rotateLeft` / `rotateRight` | `() => void` | A quarter turn |
| `toggleFullScreen` | `() => void` | Needs a `Frame`. Browsers only allow it in response to a click or a key |
| `openSearch` / `closeSearch` | `() => void` | Opening also moves the focus to the search box. Closing removes the highlights and keeps the query |
| `setSearch` | `(changes: Partial<SearchOptions>) => void` | Changes `query`, `matchCase`, `wholeWord` or `highlightAll`. A `query` also opens the search |
| `nextMatch` / `previousMatch` | `() => void` | Continues at the other end of the document |
| `download` | `() => Promise<void>` | Saves the original file |
| `print` / `cancelPrint` | `() => Promise<void>` / `() => void` | Prepares every page, then opens the browser's print window |
| `submitPassword` | `(password: string) => void` | Answers a `passwordRequest` |

Every action keeps a stable identity across renders, so it is safe in a
dependency array. They also work while a page is still drawing: a new zoom cancels
the old drawing, and several quick steps all count.
