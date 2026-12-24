---
title: Testing your app
description: Test an app that uses the viewer.
---

pdf.js needs a worker and a real canvas, so it does not run under jsdom. Mock
it in your own tests:

```ts
vi.mock("rx-pdf-viewer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("rx-pdf-viewer")>()),
  RxPdfViewer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
```

If you want to test against the real components, you also need a 2D canvas
stub, because jsdom's `getContext` returns `null`. The library's own
[`src/test/setup.ts`](https://github.com/rrijvy/rx-pdf-viewer/blob/main/src/test/setup.ts) is a working
example you can copy.
