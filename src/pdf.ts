import * as pdfjs from "pdfjs-dist/build/pdf.mjs";
import type PDFJS from "pdfjs-dist/types/src/pdf.d.ts";
const pdfjsLib: typeof PDFJS = pdfjs as unknown as typeof PDFJS;
export default pdfjsLib;

// pdfjs-dist@6's getDocument() dropped its bare string/URL/TypedArray overloads —
// it now only accepts a DocumentInitParameters object (a plain string src.url would
// silently fail to load, since getDocument reads src.url/src.data unconditionally).
export const toDocumentInitParameters = (documentSrc: string | URL | ArrayBuffer) =>
  documentSrc instanceof ArrayBuffer ? { data: documentSrc } : { url: documentSrc };
