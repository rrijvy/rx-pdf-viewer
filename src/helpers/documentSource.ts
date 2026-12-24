import type { DocumentInitParameters } from "pdfjs-dist/types/src/display/api";
import type { DocumentOptions } from "../types";

// pdf.js takes ownership of the buffer it is given and leaves it empty, so it gets a copy.
export const toDocumentParameters = (
  documentSrc: string | URL | ArrayBuffer,
  documentOptions?: DocumentOptions
): DocumentInitParameters => {
  const { url: _url, data: _data, ...options } = (documentOptions ?? {}) as DocumentInitParameters;
  return documentSrc instanceof ArrayBuffer
    ? { ...options, data: documentSrc.slice(0) }
    : { ...options, url: documentSrc };
};
