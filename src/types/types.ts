import useRxPdfViewer from "../hooks/useRxPdfViewer";

export type PdfViewerHookParams = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
};

export type RxPdfViewerHookType = ReturnType<typeof useRxPdfViewer>;

export type PdfViewerProps = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  documentName?: string;
  showToolbar?: boolean;
};

export type PdfPageViewerProps = {
  pdfViewerHook: RxPdfViewerHookType;
};
