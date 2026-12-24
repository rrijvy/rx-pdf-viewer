---
title: Troubleshooting
description: Common problems and what usually causes them.
---

| What you see | Usual cause |
| --- | --- |
| Blank area, console mentions the worker | `workerSrc` is wrong, or points at `pdf.min.mjs` instead of `pdf.worker.min.mjs` |
| Worked on 1.x, broken after upgrading | The worker file is now `pdf.worker.min.mjs`. See [the worker file](/rx-pdf-viewer/guides/getting-started/#the-worker-file) |
| `require() of ES Module` | This package is ESM only. Import it, do not `require()` it |
| Page renders, but selecting text highlights the wrong place | `rx-pdf-viewer/dist/index.css` was never imported |
| `useRxPdf must be called inside <RxPdfViewer>` | The component calling it is not under the provider — check it is a child, not a sibling |
| `window`, `document` or `DOMMatrix is not defined` | Server-side rendering. See [Next.js](/rx-pdf-viewer/guides/frameworks/#nextjs-app-router) |
| `getDocument` type error in your own pdf.js code | pdf.js 6 wants `getDocument({ url })`, not `getDocument(url)` |
| Worker fails only in production | The worker file is not deployed. Confirm it is in your published `public/` output |
| `Setting up fake worker failed` | The `workerSrc` URL returns HTML (usually your app's 404 page) instead of JavaScript |
| Some Chinese, Japanese or Korean text, or a scanned image, is missing | pdf.js needs extra files. See [extra pdf.js files](/rx-pdf-viewer/guides/opening-files/#extra-pdfjs-files) |
| `PasswordException` | The file is protected. Add a [`PasswordForm`](/rx-pdf-viewer/guides/password-protected-files/) |
| `Pages` is empty or very short | It fills the element around it. Give that element a height |
