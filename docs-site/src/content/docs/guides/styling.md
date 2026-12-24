---
title: Colours and styles
description: Change the colours, use the light theme, or replace the look of any part.
---

## Colours

Set these CSS variables on any element around the viewer:

| Variable | Colours |
| --- | --- |
| `--rx-pdf-surface` | Toolbar and thumbnail strip |
| `--rx-pdf-background` | Area behind the pages |
| `--rx-pdf-text` | Toolbar and thumbnail text |
| `--rx-pdf-field` | Page number and zoom boxes |
| `--rx-pdf-hover` | Buttons and thumbnails under the pointer |
| `--rx-pdf-accent` | Current thumbnail and keyboard focus |
| `--rx-pdf-color-scheme` | Scrollbars: `dark` or `light` |

The viewer is dark by default. Put `rx-pdf-light` on an element around it for the
light theme, or `rx-pdf-auto` to follow the reader's system. Slots that you move
elsewhere with `container` need the class around them too.

## Your own styles

Every part accepts `className` and `style`. Your `className` replaces the built-in one, so you start
from an unstyled part and the library's own look does not get in the way.

To swap a button's icon and label:

```tsx
<RxPdfViewer.NextPageButton className="my-button" title="Go forward">
  <ChevronRightIcon />
</RxPdfViewer.NextPageButton>
```

The [custom components example](/rx-pdf-viewer/examples/custom-components/) changes both the colours and a button.
