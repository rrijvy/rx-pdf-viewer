---
title: TypeScript
description: The types that the package exports.
---

The package ships its own types; nothing extra to install. The useful ones:

```ts
import type {
  RxPdfViewerProps,
  DocumentOptions,
  RxPdfContextValue,
  SlotProps,
  PageSlotProps,
  ThumbnailsSlotProps,
  ButtonSlotProps,
  PagesSlotProps,
  PagesMode,
  FitMode,
  FrameSlotProps,
  RotateButtonSlotProps,
  SearchOptions,
  SearchState,
  SearchBarSlotProps,
  SearchInputSlotProps,
  Destination,
  OutlineItem,
  ViewerTask,
} from "rx-pdf-viewer";
```

`RxPdfContextValue` is what `useRxPdf()` returns, which is handy when passing
viewer state into a function of your own.
