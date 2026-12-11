import { DocumentInitParameters } from "pdfjs-dist/types/src/display/api";

export const toDocumentParameters = (
  documentSrc: string | URL | ArrayBuffer
): DocumentInitParameters =>
  documentSrc instanceof ArrayBuffer ? { data: documentSrc } : { url: documentSrc };
