import type { DocumentOptions } from 'rx-pdf-viewer'

export { default as workerSrc } from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

/** Where the app keeps the folders below, copied from pdfjs-dist. */
const folder = `${import.meta.env.BASE_URL}pdfjs/`

/** Optional. Some Chinese, Japanese and Korean files and some scans need these folders from pdfjs-dist. */
export const documentOptions: DocumentOptions = {
  cMapUrl: `${folder}cmaps/`,
  standardFontDataUrl: `${folder}standard_fonts/`,
  wasmUrl: `${folder}wasm/`,
}
