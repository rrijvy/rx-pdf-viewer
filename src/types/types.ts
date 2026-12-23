import useRxPdfViewer from "../hooks/useRxPdfViewer";

export type PdfViewerHookParams = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  /** Called when the document fails to load, or a page fails to render (except when superseded by a newer render). Errors are also always logged via `console.error`, whether or not this is provided. */
  onError?: (error: Error) => void;
};

export type RxPdfViewerHookType = ReturnType<typeof useRxPdfViewer>;

export type PdfViewerProps = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  documentName?: string;
  showToolbar?: boolean;
  /** Called when the document fails to load, or a page fails to render (except when superseded by a newer render). Errors are also always logged via `console.error`, whether or not this is provided. */
  onError?: (error: Error) => void;
};

export type PdfPageViewerProps = {
  pdfViewerHook: RxPdfViewerHookType;
};
