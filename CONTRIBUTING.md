# Contributing

Issues and pull requests are welcome at
[github.com/rrijvy/rx-pdf-viewer](https://github.com/rrijvy/rx-pdf-viewer).

## Developing the library

```bash
npm install
npm run lint          # type-check with tsc
npm test              # run the test suite once
npm run test:watch    # re-run on change
npm run test:coverage # coverage report
npm run build         # emit dist/ with tsup
```

Tests use vitest with Testing Library, in two layers:

- **Component tests** run under jsdom with pdf.js replaced by a stub
  (`src/test/pdfMock.ts`) that records what the library asked it to render. Fast,
  and the assertions are about behaviour rather than pixels.
- **Integration tests** (`src/test/realPdfjs.test.ts`) run under node against
  the **real** pdf.js, loading a PDF built in memory by
  `src/test/fixtures/makePdf.ts`. These exist so that a change in pdf.js's own
  API is caught, which the mocked tests cannot see.

Running the suite prints one pdf.js warning, `Please use the legacy build in
Node.js environments`. That is expected: one test imports the package entry
point — and so the browser build of pdf.js — to check every export is present,
and jsdom is not a real browser.

Rasterising a page is **not** covered by the tests. That needs a real canvas,
so check it in the playground before publishing.

## The playground

`playground/` is a small React 19 app made with `npm create vite@latest`. It uses
the library as your app would, through [examples you can copy](playground/README.md):

- **Basic**: the ready-made toolbar and pages.
- **Custom components**: your own zoom and page controls, look and colours.
- **Full viewer**: every feature, in a layout like Chrome's PDF viewer. Its samples cover
  long, mixed-size, rotated, Chinese, scanned, password-protected and broken files, and one
  with links and an outline. It can open your own files too.

```bash
npm --prefix playground install   # once
npm run playground                # http://localhost:5173
```

It imports from `src/` directly, not from `dist/`, so your edits show without
building first. `playground/scripts/prepare.mjs` writes the samples each time it
starts.

## The documentation

The site is in `docs-site/`, and its pages are in `docs-site/src/content/docs`. When you change what the
library does, change its page too.

```bash
npm --prefix docs-site install   # once
npm run docs                     # http://localhost:4321/rx-pdf-viewer/
```

It also needs the playground's packages, for the running examples. See
[docs-site/README.md](docs-site/README.md).

Pushing to `main` publishes the site, through `.github/workflows/docs.yml`.
