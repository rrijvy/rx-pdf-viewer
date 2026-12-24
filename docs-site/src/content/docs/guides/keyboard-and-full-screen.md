---
title: Keyboard and full screen
description: Turn on the keyboard shortcuts and show the viewer on the whole screen.
---

`RxPdfViewer` renders no element of its own, so these two need one. Put a `Frame`
around the part of your layout that belongs to the viewer:

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/report.pdf">
  <RxPdfViewer.Frame shortcuts className="reader">
    <RxPdfViewer.Toolbar />
    <RxPdfViewer.FullScreenButton />
    <RxPdfViewer.Pages />
  </RxPdfViewer.Frame>
</RxPdfViewer>
```

`FullScreenButton` shows everything inside the `Frame` on the whole screen. Controls
that `container` moves elsewhere are not shown there.

`shortcuts` turns on these keys. On a Mac, use Cmd instead of Ctrl.

| Keys | Action |
| --- | --- |
| Ctrl + `+` / `-` / `0` | Zoom in / out / back to 100% |
| Ctrl + wheel, or a trackpad pinch | Zoom around the pointer |
| Ctrl + `\` | Switch between fit to page and fit to width |
| Ctrl + `[` / `]` | Rotate left / right |
| Left / Right | Previous / next page, or sideways scroll when the page is wider than the screen |
| Up / Down / Space / Page Up / Page Down | Scroll |
| Home / End | First / last page |
| F | Full screen. Esc leaves it |
| Ctrl + F | Find, when there is a [search](/rx-pdf-viewer/guides/search/) box. Esc closes it |
| Ctrl + S / Ctrl + P | Download / print, when there is a [button](/rx-pdf-viewer/guides/download-and-print/) for it |

They are off by default because they replace the browser's own. The keys work after
the reader clicks or tabs into the frame, and stop when they move elsewhere on the
page. Apart from Ctrl + F, S and P, they never act while someone types in a field, or when your app has already
called `preventDefault()` on the key. If the viewer is the whole page, add
`autoFocus` so that the keys work before the first click.

For keys of your own, listen in your app and call the actions from
[`useRxPdf`](/rx-pdf-viewer/reference/use-rx-pdf/).
