---
title: Password-protected files
description: Ask the reader for the password of a protected file.
---

Place a `PasswordForm`. It appears only while a protected file waits for its password,
and says when the password was wrong:

```tsx
<RxPdfViewer workerSrc="/pdf.worker.min.mjs" documentSrc="/protected.pdf">
  <RxPdfViewer.PasswordForm />
  <RxPdfViewer.Pages />
</RxPdfViewer>
```

It must be in your layout when the file starts loading. Without it, a protected file
fails with an error whose `name` is `PasswordException`. If you already know the
password, pass it as `documentOptions={{ password }}` instead.

For a form of your own, keep `PasswordForm` out of sight with `style` and use
`passwordRequest` and `submitPassword` from [`useRxPdf`](/rx-pdf-viewer/reference/use-rx-pdf/).
