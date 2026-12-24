---
title: Components
description: Every part you can place inside RxPdfViewer.
---

Each part is called a *slot*. Every slot accepts `className`, `style`, and `container`
([rendering outside React](/rx-pdf-viewer/guides/layout/#rendering-outside-react)). Buttons also accept
`title` and `children`.

## Display

| Slot | Renders | Extra props |
| --- | --- | --- |
| `RxPdfViewer.Pages` | The document, in its own scroll area. See [scroll view and paged view](/rx-pdf-viewer/guides/views/) | `mode?: "scroll" \| "paged"` (default `"scroll"`), `twoPages?: boolean`, `coverPage?: boolean` |
| `RxPdfViewer.Page` | A single page, without a scroll area: the page canvas, its text and its links | `pageNumber?: number` — pin it to one page instead of following the current one. Useful for a side-by-side or print preview. |
| `RxPdfViewer.Thumbnails` | A clickable preview per page; clicking jumps to it | `scale?: number` (default `0.18`), `hidePageNumbers?: boolean` |
| `RxPdfViewer.Outline` | The table of contents that some files have | |
| `RxPdfViewer.DocumentProperties` | File name and size, title, author, dates, page size and so on, as a list | |
| `RxPdfViewer.PasswordForm` | Asks for the password of a [protected file](/rx-pdf-viewer/guides/password-protected-files/), and is not there otherwise | |
| `RxPdfViewer.Frame` | An optional element around your layout. See [keyboard shortcuts and full screen](/rx-pdf-viewer/guides/keyboard-and-full-screen/) | `shortcuts?: boolean`, `autoFocus?: boolean` (both default `false`), `children` |

## Grouped controls

| Slot | Contains |
| --- | --- |
| `RxPdfViewer.Toolbar` | `PageControls` + `ZoomControls`. Pass `children` to supply your own arrangement instead. |
| `RxPdfViewer.PageControls` | Previous, page box, `/`, total, next |
| `RxPdfViewer.ZoomControls` | Zoom out, zoom box, zoom in |

## Individual controls

| Slot | Renders | Notes |
| --- | --- | --- |
| `RxPdfViewer.PreviousPageButton` | A button | Disabled on page 1 |
| `RxPdfViewer.NextPageButton` | A button | Disabled on the last page |
| `RxPdfViewer.PageInput` | A number box | Commits on Enter or blur; an out-of-range value is rejected and the old one restored |
| `RxPdfViewer.PageCount` | The total, as text | |
| `RxPdfViewer.ZoomInButton` | A button | Disabled at 500% |
| `RxPdfViewer.ZoomOutButton` | A button | Disabled at 25% |
| `RxPdfViewer.FitButton` | A button | Switches between fit to page and fit to width. Needs `Pages` |
| `RxPdfViewer.ZoomInput` | A box with the zoom, to type in | Commits on Enter or blur. Values out of range move to the nearest allowed zoom |
| `RxPdfViewer.ZoomLevel` | The zoom as plain text, e.g. `150%` | |
| `RxPdfViewer.RotateButton` | A button | `direction?: "left" \| "right"` (default `"right"`) |
| `RxPdfViewer.FullScreenButton` | A button | Needs a `Frame`. Disabled where the browser has no full screen, such as on an iPhone |
| `RxPdfViewer.DownloadButton` | A button | Saves the original file |
| `RxPdfViewer.PrintButton` | A button | Shows its progress in percent while it prepares the pages. Pressing it then cancels |

## Search

See the [search guide](/rx-pdf-viewer/guides/search/).

| Slot | Renders | Notes |
| --- | --- | --- |
| `RxPdfViewer.SearchBar` | All the parts below except `SearchButton`, while the search is open | Pass `children` to supply your own arrangement |
| `RxPdfViewer.SearchButton` | A button | Opens and closes the search |
| `RxPdfViewer.SearchInput` | The search box | `placeholder?: string`, `autoFocus?: boolean`. Enter and Shift + Enter go to the next and previous match, Esc closes |
| `RxPdfViewer.MatchCount` | The current match and the total, e.g. `2/14` | Announced by screen readers |
| `RxPdfViewer.PreviousMatchButton` / `NextMatchButton` | A button | Continues at the other end of the document |
| `RxPdfViewer.MatchCaseButton` | An on/off button | Off by default |
| `RxPdfViewer.WholeWordButton` | An on/off button | Off by default |
| `RxPdfViewer.HighlightAllButton` | An on/off button | On by default. When off, only the current match is highlighted |
| `RxPdfViewer.CloseSearchButton` | A button | |
