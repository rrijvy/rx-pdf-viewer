import { MouseEvent, ChangeEvent, ReactNode, CSSProperties } from "react";
import { PDFDocumentProxy } from "pdfjs-dist";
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
  scale?: number;
};

export type PdfControlProps = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  renderPreviousPage: (e: MouseEvent<HTMLButtonElement>) => void;
  renderNextPage: (e: MouseEvent<HTMLButtonElement>) => void;
  jumpToPage: (e: ChangeEvent<HTMLInputElement>) => void;
  zoomOut: (e: MouseEvent<HTMLButtonElement>) => void;
  zoomIn: (e: MouseEvent<HTMLButtonElement>) => void;
};

export type PdfPageViewerProps = {
  pdfViewerHook: RxPdfViewerHookType;
};

/* ---------------------------
      Slot API
---------------------------- */

/** Everything the library exposes to a host app through context. */
export type RxPdfContextValue = {
  /** The loaded pdf.js document, or undefined while loading / on error. */
  pdf: PDFDocumentProxy | undefined;
  totalPages: number;
  currentPage: number;
  scale: number;
  /** True while a page is being painted. Controls are blocked while true. */
  isRendering: boolean;
  isLoading: boolean;
  error: Error | undefined;
  canGoNext: boolean;
  canGoPrevious: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  goToPage: (pageNumber: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setScale: (scale: number) => void;
  resetScale: () => void;
  /** Used by page-rendering slots to report their progress. */
  setRendering: (isRendering: boolean) => void;
};

export type RxPdfViewerProps = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  /** Page shown first. Defaults to 1. */
  initialPage?: number;
  /** Zoom shown first. Defaults to 1. */
  initialScale?: number;
  onDocumentLoad?: (pdf: PDFDocumentProxy) => void;
  onError?: (error: Error) => void;
  children?: ReactNode;
};

/** Shared by every slot: place it here, or portal it into `container`. */
export type SlotProps = {
  /**
   * A DOM element to render this slot into, for hosts whose target node
   * lives outside the React tree. Omit it to render in place.
   */
  container?: Element | DocumentFragment | null;
  className?: string;
  style?: CSSProperties;
};

export type PageSlotProps = SlotProps & {
  /** Render a fixed page instead of following the current page. */
  pageNumber?: number;
};

export type ThumbnailsSlotProps = SlotProps & {
  /** Scale used for each thumbnail. Defaults to 0.18. */
  scale?: number;
  /** Hide the page number under each thumbnail. */
  hidePageNumbers?: boolean;
};

export type ButtonSlotProps = SlotProps & {
  title?: string;
  /** Replace the default icon. */
  children?: ReactNode;
};
