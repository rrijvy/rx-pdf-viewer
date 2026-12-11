import { CSSProperties, ReactNode } from "react";
import { PDFDocumentProxy } from "pdfjs-dist";

export type RxPdfContextValue = {
  pdf: PDFDocumentProxy | undefined;
  totalPages: number;
  currentPage: number;
  scale: number;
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
  setRendering: (isRendering: boolean) => void;
};

export type RxPdfViewerProps = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  initialPage?: number;
  initialScale?: number;
  onDocumentLoad?: (pdf: PDFDocumentProxy) => void;
  onError?: (error: Error) => void;
  children?: ReactNode;
};

export type PdfViewerScrollProps = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  scale?: number;
};

export type SlotProps = {
  container?: Element | DocumentFragment | null;
  className?: string;
  style?: CSSProperties;
};

export type PageSlotProps = SlotProps & {
  pageNumber?: number;
};

export type ThumbnailsSlotProps = SlotProps & {
  scale?: number;
  hidePageNumbers?: boolean;
};

export type ButtonSlotProps = SlotProps & {
  title?: string;
  children?: ReactNode;
};
