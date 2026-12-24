# rx-pdf-viewer examples

Small apps built with `rx-pdf-viewer`, from the simplest to the most complete. Each
one has its own folder in `src/examples`, so you can copy what you need.

| Example | Shows | Start with |
| --- | --- | --- |
| Basic | The ready-made toolbar and pages, in one short file | [Basic.tsx](src/examples/basic/Basic.tsx) |
| Custom components | Your own zoom slider and page list, a ready-made button with your own look, and your own colours | [MyZoom.tsx](src/examples/custom-components/MyZoom.tsx) |
| Full viewer | Every feature, arranged like Chrome's PDF viewer | [FullViewer.tsx](src/examples/full-viewer/FullViewer.tsx) |

## Run it

From the root of the repository:

```bash
npm install                      # once
npm --prefix playground install  # once
npm run playground               # http://localhost:5173
```

## Use an example in your app

1. Install the library: `npm install rx-pdf-viewer pdfjs-dist`.
2. Import `rx-pdf-viewer/dist/index.css` once, as in [main.tsx](src/main.tsx).
3. Copy the example's folder and [pdfSetup.ts](src/pdfSetup.ts). Its `?url` import is
   for Vite. For other tools, see "Framework setup" in the [main README](../README.md#framework-setup).
4. Give the element around the example a height, because it fills that element.
5. Change `documentSrc` to your own file.

`documentOptions` in `pdfSetup.ts` points to folders that the playground copies from
`pdfjs-dist`. To use it, copy them too, as described under
[Extra pdf.js files](../README.md#extra-pdfjs-files-and-request-options).

## Add an example

Make a folder in `src/examples` and add it to the list in [App.tsx](src/App.tsx). The folder's
name is also its address: `http://localhost:5173/#basic`.
