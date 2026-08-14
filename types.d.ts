/// <reference types="pdfjs-dist/types/src/pdf.d.ts" />
/// <reference types="pdfjs-dist/web/pdf_viewer.d.mts" />

declare module "pdfjs-dist/build/pdf.mjs" {
  import type PDFJS from "pdfjs-dist/types/src/pdf.d.ts";
  const pdfjs: typeof PDFJS;
  export default pdfjs;
}

declare module "pdfjs-dist/web/pdf_viewer.mjs" {
  import type PDFJSWEB from "pdfjs-dist/web/pdf_viewer.d.mts";
  const pdfjsWeb: typeof PDFJSWEB;
  export default pdfjsWeb;
}
