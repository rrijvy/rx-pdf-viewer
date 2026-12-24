import type { CSSProperties, ReactNode } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { DocumentInitParameters } from "pdfjs-dist/types/src/display/api";

export type DocumentOptions = Omit<DocumentInitParameters, "url" | "data">;

/** Zoom so that the pages fill the width, or so that a whole page is visible. */
export type FitMode = "width" | "page";

/** A place in the document: a name the file defines, or pdf.js's explicit form. */
export type Destination = string | unknown[];

export type OutlineItem = {
  title: string;
  bold: boolean;
  italic: boolean;
  /** Where it leads inside the document. */
  dest: Destination | null;
  /** Set instead of `dest` when it leads to a web address. */
  url: string | null;
  /** Negative when the chapter should start closed. */
  count?: number;
  items: OutlineItem[];
};

/** What the viewer was doing when something went wrong. */
export type ViewerTask = "load" | "download" | "print";

export type SearchOptions = {
  query: string;
  matchCase: boolean;
  wholeWord: boolean;
  /** When false, only the current match is highlighted. */
  highlightAll: boolean;
};

export type SearchState = SearchOptions & {
  isOpen: boolean;
  /** True until every page has been searched. The counts grow meanwhile. */
  isSearching: boolean;
  totalMatches: number;
  /** Counted from 1, in reading order. 0 when there is none. */
  currentMatch: number;
};

export type RxPdfContextValue = {
  pdf: PDFDocumentProxy | undefined;
  totalPages: number;
  currentPage: number;
  scale: number;
  /** Set while the zoom follows the size of `Pages`. Any other zoom action ends it. */
  fit: FitMode | undefined;
  /** Degrees turned clockwise by the reader: 0, 90, 180 or 270. */
  rotation: number;
  search: SearchState;
  /** Undefined until it is known, and empty when the file has none. */
  outline: OutlineItem[] | undefined;
  /** From 0 to 1 while the pages are being prepared for printing. */
  printProgress: number | undefined;
  /** Set while a protected file waits for its password, which needs a `PasswordForm`. */
  passwordRequest: "needed" | "wrong" | undefined;
  isLoading: boolean;
  error: Error | undefined;
  canGoNext: boolean;
  canGoPrevious: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  goToPage: (pageNumber: number) => void;
  /** Goes to where a link or an outline item leads. Does nothing if that place does not exist. */
  goToDestination: (destination: Destination) => Promise<void>;
  nextPage: () => void;
  previousPage: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setScale: (scale: number) => void;
  resetScale: () => void;
  setFit: (fit: FitMode) => void;
  setRotation: (degrees: number) => void;
  rotateLeft: () => void;
  rotateRight: () => void;
  isFullScreen: boolean;
  /** False without a `Frame`, and in browsers that do not support it. */
  canFullScreen: boolean;
  toggleFullScreen: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  /** Changes any of the options. A `query` also opens the search. */
  setSearch: (changes: Partial<SearchOptions>) => void;
  nextMatch: () => void;
  previousMatch: () => void;
  /** Saves the original file. Failures go to `onError`. */
  download: () => Promise<void>;
  /** Prepares every page, then opens the browser's print window. Failures go to `onError`. */
  print: () => Promise<void>;
  cancelPrint: () => void;
  submitPassword: (password: string) => void;
};

export type RxPdfViewerProps = {
  workerSrc: string;
  documentSrc: string | URL | ArrayBuffer;
  documentOptions?: DocumentOptions;
  /** The name to save the file under. By default the one from the server or the address. */
  fileName?: string;
  initialPage?: number;
  initialScale?: number | FitMode;
  onDocumentLoad?: (pdf: PDFDocumentProxy) => void;
  onError?: (error: Error, during: ViewerTask) => void;
  onPageError?: (error: Error, pageNumber: number) => void;
  children?: ReactNode;
};

export type SlotProps = {
  container?: Element | DocumentFragment | null;
  className?: string;
  style?: CSSProperties;
};

export type PageSlotProps = SlotProps & {
  pageNumber?: number;
};

export type PagesMode = "scroll" | "paged";

export type PagesSlotProps = SlotProps & {
  mode?: PagesMode;
  /** Shows two pages side by side. */
  twoPages?: boolean;
  /** With `twoPages`, leaves the first page alone, as in a book. */
  coverPage?: boolean;
};

export type FrameSlotProps = SlotProps & {
  /** Turns on the keyboard shortcuts and Ctrl + wheel, which replace the browser's own. */
  shortcuts?: boolean;
  /** Takes the focus when it appears, so that the shortcuts work before the first click. */
  autoFocus?: boolean;
  children?: ReactNode;
};

export type SearchBarSlotProps = SlotProps & {
  children?: ReactNode;
};

export type SearchInputSlotProps = SlotProps & {
  placeholder?: string;
  autoFocus?: boolean;
};

export type ThumbnailsSlotProps = SlotProps & {
  scale?: number;
  hidePageNumbers?: boolean;
};

export type ButtonSlotProps = SlotProps & {
  title?: string;
  children?: ReactNode;
};

export type RotateButtonSlotProps = ButtonSlotProps & {
  direction?: "left" | "right";
};
