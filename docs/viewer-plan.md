# Viewer and playground plan

Status: **phases 0 to 5 are done. Phase 6 is not started.**

The goal is a playground that looks and feels like Chrome's PDF viewer, built only
from pieces the library exports. If the playground needs something the library
cannot do, the library gets the feature. The playground does not work around it.

This version was checked against the whole codebase at `32c740d`, and against the
library running in a browser. Section 8 lists what changed between versions.

## 1. The two viewing modes

| | Scroll view | Paged view |
| --- | --- | --- |
| Main area | All pages stacked vertically | One page at a time |
| Changing page | Scroll, or jump from the toolbar or a thumbnail | Pick a thumbnail, or use next/previous |
| Current page | The page most visible on screen | The selected page |
| Sidebar | Optional, closed by default | Open by default |

Both modes share one document, page number, zoom, rotation and search. Switching
mode keeps your place.

## 2. Playground layout

```
+--------------------------------------------------------------------------+
| [=] file.pdf     1 / 3  |  -  100%  +  |  fit  rotate    find  save  ... |
+--------------+-----------------------------------------------------------+
|  +-------+   |                                                           |
|  | page  |   |              +---------------------------+                |
|  +-------+   |              |                           |                |
|      1       |              |                           |                |
|  +-------+   |              |           page            |                |
|  | page  |   |              |                           |                |
|  +-------+   |              +---------------------------+                |
|      2       |                                                           |
+--------------+-----------------------------------------------------------+
```

- Dark toolbar in three groups: menu and file name on the left; page, zoom, fit
  and rotate in the centre; find, download, print and more on the right. Buttons
  appear in the phase that builds them, never as dead buttons.
- Collapsible sidebar with small centred thumbnails. The current one has a blue
  outline and stays scrolled into view.
- Dark page background, with the page centred.
- On narrow screens the sidebar opens over the page, and less-used buttons move
  into the "more" menu.
- The scroll/paged switch lives in the toolbar. Chrome has no such switch, so this
  is our own addition.
- Playground only: open a local file, and load sample files. Samples cover a long
  document, mixed page sizes, rotated pages, Chinese or Japanese text, a scan, a
  password and a broken file. Today's only sample is three plain A4 pages, which
  hides most of the problems in section 3.

## 3. Problems found in the library

All of them are fixed, with tests. The table describes the library as it was before
phase 0.

"Tested" means reproduced in the browser. "Code" means found by reading only.

| # | Problem | Evidence | Phase |
| --- | --- | --- | --- |
| 1 | On rotated pages, selectable text sits in the wrong place. Commit `a4f31ec` caused this by dropping one rotation rule along with pdf.js's stylesheet. Restoring the rule fixed it in a test | Tested | 0 |
| 2 | A picked file (`ArrayBuffer`) fails to load under React StrictMode, or when the viewer is mounted again with the same data. pdf.js takes ownership of the data on first use | Tested | 0 |
| 3 | If `Page` is removed while drawing, the viewer stays "drawing" and ignores every page and zoom action until a `Page` finishes drawing again. Switching modes would trigger this | Tested | 0 |
| 4 | Loading a shorter document keeps the old page number: "page 5 of 2", with the old text still in place | Tested | 0 |
| 5 | `PdfViewerScroll` shows nothing for a bad file, and the error goes uncaught | Tested | 1, when it is replaced |
| 6 | The package refuses to install beside React 19, although the README says "18 or newer". The tests pass on React 19; the type check fails in 4 files | Tested | 0 |
| 7 | Text in some Chinese, Japanese and Korean files is not drawn, because apps cannot give pdf.js the location of its character maps. Giving it the location fixed it in a test | Tested | 0 |
| 8 | JPEG 2000 images, common in scans, are not drawn for the same reason, and the same kind of fix worked. JBIG2 images use the same loading code but were not tested | Tested | 0 |
| 9 | Pages using the PDF "user unit" setting get misplaced text | Tested | 0 |
| 10 | Fast input is lost: five quick zoom steps moved the zoom by three | Tested | 1 |
| 11 | The page goes blank at the start of every redraw, so zooming flickers | Tested | 1 |
| 12 | Pages look soft on high-density screens: at double density the canvas still gets only one pixel per CSS pixel | Tested | 1 |
| 13 | Scroll view keeps every page in memory: the canvases for 150 small pages add up to 144 MB | Tested | 1 |
| 14 | Errors while drawing a page are swallowed. Asking for a page that does not exist leaves the previous page on screen, which the README's two-page recipe hits on the last page | Tested | 1 |
| 15 | Writing `documentSrc={new URL(...)}` directly in the markup reloads the file on every render of the parent. If `onDocumentLoad` updates the parent, it never stops | Tested | 0 |
| 16 | `initialPage` and `initialScale` are not checked: page 9 of a 3-page file and 10% zoom are both accepted | Tested | 0 |
| 17 | `onDocumentLoad` can run an outdated version of the app's function if the app re-renders while the file loads. `onError` is written the same way | Tested | 0 |

## 4. Feature list

**Today** describes the library on `main`: *Yes*, *Partly* or *No*.

### Viewing

| Feature | Today | Phase | Notes |
| --- | --- | --- | --- |
| Paged view | Yes | 1 | `Pages mode="paged"`, or `Page` for custom layouts |
| Scroll view | Yes | 1 | `Pages mode="scroll"` |
| Switch mode without losing your place | Yes | 1 | |
| Sharp pages on high-density screens | Yes | 1 | With a size limit, because browsers refuse very large canvases. On a double-density screen, an A4 page is drawn at full sharpness up to about 290% |
| Large documents | Yes | 1 | Only the pages and thumbnails near the screen are drawn and kept |
| Mixed page sizes | Yes | 1 | |
| Loading and error states | Yes | 1 | `onPageError` reports drawing errors |
| Page rotation | Yes | 3 | Button and shortcuts |
| Full screen | Yes | 3 | Covers the `Frame`. Not available on iPhones |
| Two pages side by side | Yes | 5 | In both views, with or without the first page on its own |

### Zoom

| Feature | Today | Phase | Notes |
| --- | --- | --- | --- |
| Zoom buttons | Yes | 2 | Preset steps from 25% to 500% |
| Fit to width, fit to page | Yes | 2 | Keeps fitting when the window or sidebar changes size. Scroll view uses one zoom for all pages |
| Ctrl + mouse wheel, trackpad pinch | Yes | 3 | Zooms around the pointer |
| Type a zoom value | Yes | 3 | |
| Touch pinch | No | 6 | |

### Navigation

| Feature | Today | Phase | Notes |
| --- | --- | --- | --- |
| Next, previous, type a page number | Yes | 1 | |
| Current page follows scrolling | Yes | 1 | |
| Smooth jump to a page | Yes | 1 | Respects the "reduce motion" setting. Long jumps are instant |
| Thumbnail sidebar | Yes | 1 | Done early, because phase 1 rewrote its drawing. Follows the current page and works with the keyboard |
| Links inside the PDF | Yes | 5 | Both web links and jumps to an exact place |
| Document outline (bookmarks) | Yes | 5 | Second tab in the sidebar |

### Text and search

| Feature | Today | Phase | Notes |
| --- | --- | --- | --- |
| Select and copy text | Yes | 3 | The selection no longer jumps in gaps between lines |
| Find in document | Yes | 4 | Match count, next/previous, highlight all, match case, whole word. Also finds text on pages that are not drawn |

### Document actions

| Feature | Today | Phase | Notes |
| --- | --- | --- | --- |
| Pass extra loading options | Yes | 0 | Character maps, fonts, image decoders, request headers, cookies. Must not cause problem 15 when written directly in the markup |
| Download | Yes | 5 | The original file |
| Print | Yes | 5 | As pictures at 150 dots per inch, each page on its own paper size. Shows progress and can be cancelled |
| Password-protected files | Yes | 5 | `PasswordForm` asks for it |
| Document properties | Yes | 5 | `DocumentProperties` |
| Fill in forms | No | 6 | |
| Draw, add text, undo, redo | No | 6 | A large project of its own |
| Attachments | No | 6 | |

### Quality

| Feature | Today | Phase | Notes |
| --- | --- | --- | --- |
| React 18 and 19 | Yes | 0 | |
| Toolbar and sidebar on small screens | Yes | 2 | In the playground: the sidebar slides over the page, and pages fit the width |
| Light and dark theme | Yes | 2 | `rx-pdf-light` and `rx-pdf-auto` classes, over CSS variables |
| Full keyboard and screen reader use | Partly | 2-4 | Everything works with the keyboard. Not yet tried with a real screen reader |

**Left out:** Chrome's "Summarize" and "Save to Drive", which are Google services.

## 5. Keyboard shortcuts

On Mac, Ctrl becomes Cmd. Each shortcut arrives with its feature.

| Keys | Action | Phase |
| --- | --- | --- |
| Ctrl + `+` / Ctrl + `-` / Ctrl + `0` | Zoom in / out / reset | 3 |
| Ctrl + wheel | Zoom around the pointer | 3 |
| Ctrl + `\` | Switch between fit to page and fit to width | 3 |
| Ctrl + `[` / Ctrl + `]` | Rotate left / right | 3 |
| Left / Right | Previous / next page, or sideways scroll when the page is wider than the screen | 3 |
| Up / Down / Space / Page Up / Page Down | Scroll | 3 |
| Home / End | First / last page | 3 |
| F | Full screen | 3 |
| Ctrl + F, then Enter / Shift + Enter | Find, then next / previous match | 4 |
| Ctrl + P / Ctrl + S | Print / download | 5 |
| Esc | Close find, or leave full screen | 3-4 |

These replace browser shortcuts, so the library leaves them **off by default**.
When on, they act only while focus is in the viewer, never while someone is typing
in a field. The playground turns them on.

## 6. Library structure

The slot idea stays: `RxPdfViewer` holds the state, and your app places the parts.
Names are proposals.

```tsx
// Scroll view: no sidebar, controls in your own header
<RxPdfViewer workerSrc={workerSrc} documentSrc={file}>
  <MyHeader>
    <RxPdfViewer.PageControls />
    <RxPdfViewer.ZoomControls />
  </MyHeader>
  <RxPdfViewer.Pages mode="scroll" />
</RxPdfViewer>

// Paged view, with shortcuts and full screen covering the whole layout
<RxPdfViewer workerSrc={workerSrc} documentSrc={file}>
  <RxPdfViewer.Frame shortcuts className="my-layout">
    <RxPdfViewer.Toolbar />
    <RxPdfViewer.Thumbnails />
    <RxPdfViewer.Pages mode="paged" />
  </RxPdfViewer.Frame>
</RxPdfViewer>
```

| Layer | Contains |
| --- | --- |
| State (`RxPdfViewer`, `useRxPdf`) | Document, page, zoom, fit, rotation, search, and the actions on them |
| Display slots | `Pages` (new), `Page`, `Thumbnails`, `Outline` (new) |
| Wrapper | `Frame` (new, optional) |
| Control slots | Existing ones, plus `FitButton`, `RotateButton`, `SearchBar`, `FullScreenButton`, `DownloadButton`, `PrintButton`, `PasswordForm`, `DocumentProperties` |
| Playground | Only the arrangement, the Chrome look, sample files and the file picker |

Changes underneath, all done:

1. **Scroll view joins the shared state.** `Pages` replaces `PdfViewerScroll`,
   which loads its own separate copy of the document.
2. **`Pages` owns its scroll area.** Fit, current page and Ctrl + wheel all need to
   know the size and position of the visible area. `Page` stays for custom
   layouts, but cannot fit itself.
3. **An optional `Frame` element.** `RxPdfViewer` renders no element of its own, and
   a test protects that. Full screen and shortcuts need one to attach to. Controls
   placed elsewhere with `container` sit outside it, so they are not shown in full
   screen.
4. **Input is never blocked by drawing.** A new action cancels the old drawing, and
   the old picture stays, stretched, until the new one is ready.
5. **`ControlHelper` and `setRendering` leave the public API.** They exist to block
   input while drawing. The test "blocks every action" changes with them.
6. **Rotation is part of page size from phase 1**, even though its button comes in
   phase 3. Adding it later would mean redoing fit and scroll positions.
7. **Library class names get an `rx-pdf-` prefix.** Names like `.toolbar` and `.flex`
   can clash with the app using the library. The CSS variables need it too.

Changes 1, 5 and 7 broke the unreleased 2.0.0 API, and `isRendering` went with `setRendering`. That is cheap now: npm's latest
version is 1.0.39, so 2.0.0 has not been released.

**Our own page drawing, or pdf.js's ready-made viewer?** pdf.js ships a
`PDFViewer` with scrolling, search and links included. It would be quicker, but it
controls its own page elements and needs its own stylesheet, which works against
placing parts freely and is the file that leaked dark mode into host pages.
Recommendation: keep our own drawing. The cost is writing search, links and
selection handling ourselves.

## 7. Order of work

| Phase | Result | Depends on |
| --- | --- | --- |
| 0. Fix what is broken | Problems 1-4, 6-9 and 15-17, each with a test that fails first | - |
| 1. Both modes | New `Pages`, shared state, sharp pages, low memory. New playground with a simple toolbar and mode switch | 0 |
| 2. Chrome layout | Full toolbar and sidebar, fit, finer zoom, themes, small screens | 1 |
| 3. Feels like Chrome | Shortcuts, Ctrl + wheel, rotation, full screen, steadier text selection | 2 |
| 4. Search | Find bar with highlights | 3, for Ctrl + F |
| 5. Document features | Download, print, links, outline, properties, passwords, two-page view | 3, for Ctrl + P and Ctrl + S |
| 6. Later, if wanted | Forms, drawing and text, attachments, touch pinch | - |

Phases 4 and 5 can swap. 2.0.0 is best released after phase 2 at the earliest.

Each phase ends with something to try, plus tests and README updates. The automated tests use a fake canvas, so scrolling, sharpness, selection
and fit also need checking in a real browser each time.

**Playground setup.** Tried in a scratch copy with today's
`npm create vite@latest`, which creates a React 19 app. Three things are needed:

- One shared copy of React (`resolve.dedupe` in the Vite config). Without it the
  build contained two copies, which breaks hooks.
- The React 19 type fixes from problem 6, now done.
- The template's `verbatimModuleSyntax` rule rejects how the library imports types.
  Change the library to `import type`, which also suits other strict apps.

It should have its own type check, since the root one covers only `src/`.

## 8. What changed

**Phase 5**

- Done as planned. Two pages side by side is a setting of `Pages`, not a third view.
- Printing the 300-page sample takes about 17 seconds to prepare. The reader's rotation does
  not change the print.
- A link keeps the reader's zoom, even when the file asks for another.
- `onError` now also says whether loading, saving or printing failed.
- In the playground, full screen and the theme moved into the new "more" menu. On small
  screens download, print and rotate are there too.

**Phase 4**

- Done as planned. `SearchBar` is made of smaller slots, so an app can arrange its own.
- Also ignores accents, and finds phrases and hyphenated words across lines. A phrase that
  continues on the next page is not found.
- Highlights are drawn between the picture and the text, so they do not affect selection.

**Phase 3**

- Done as planned. The keys keep working when a focused button becomes disabled, which
  drops the browser's focus.
- `ZoomControls` now holds a box to type in. `ZoomLevel` is still there as plain text.
- Found on the way: redrawing on every step of a pinch made it stutter, at about 100 ms a
  frame on the 300-page sample. Pages are now redrawn when the zoom settles, at about 20 ms.
- The playground's small-screen layout starts at 900 pixels, because the toolbar grew.

**Phase 2**

- Done as planned. The playground has its own light and dark button, which Chrome does not.
- Fixed on the way: leaving the page number box scrolled back to the top of the page.

**Phases 0 and 1**

- Done as planned, plus the thumbnail sidebar from phase 2 and the `setRotation` action
  from phase 3.
- The password-protected sample came later, with phase 5.

**Third version**

- Added problems 15-17, and tested the claims that had only been read in code, apart from JBIG2.
- Phases 4 and 5 now depend on phase 3, because their shortcuts need `Frame`. The
  second version never said which phase builds `Frame`.
- Playground setup now lists what a real trial run needed.

**Second version**

- Added phase 0. The first version listed missing features but no existing bugs.
- Split the old phase 1, which was too large, into phases 1 and 2.
- Added loading options, React 19 support, mixed page sizes and the `Frame` slot.
- Rotation now shapes the page-size work in phase 1.
- Text selection went from "Yes" to "Partly", and two-page view and document
  properties from "No" to "Partly".
- Shortcuts for find, print and download moved to the phases that build them.

## 9. Decisions needed

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | Change the 2.0.0 API before release? | Yes, while nobody depends on it |
| 2 | Should scroll view offer the sidebar too? | Yes, closed by default and opened from the menu button |
| 3 | Where does the playground live? | A new `playground/` made with `npm create vite@latest`, replacing `demo/` |
| 4 | Should the library ship the Chrome look? | No. The library ships neutral parts; the playground holds the Chrome look as an example to copy |
| 5 | Is phase 6 in scope? | Not for now |
| 6 | Support React 19? | Yes, alongside 18 |
