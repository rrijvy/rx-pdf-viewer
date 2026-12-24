import type { DocumentOptions } from 'rx-pdf-viewer'

export { default as workerSrc } from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

/** Optional. Some Chinese, Japanese and Korean files and some scans need these folders from pdfjs-dist. */
export const documentOptions: DocumentOptions = {
  cMapUrl: '/pdfjs/cmaps/',
  standardFontDataUrl: '/pdfjs/standard_fonts/',
  wasmUrl: '/pdfjs/wasm/',
}
