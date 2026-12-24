import { createContext } from "react";
import type { MutableRefObject } from "react";
import type { PagePoint } from "../helpers/destination";
import type { PageSize, Pairing } from "../helpers/layout";
import type { Reveal, SearchResults } from "../hooks/useSearch";
import type { RxPdfContextValue } from "../types";

export type ControlName = "search" | "download" | "print" | "password";

/** What the library's own slots share, on top of what apps get from `useRxPdf`. */
export type RxPdfInternals = {
  pageSizes: PageSize[];
  /** Changes on every `goToPage`, even to the current page, so that the scroll area follows. */
  jump: { pageNumber: number; id: number; at?: PagePoint };
  /** Records the page the reader scrolled to, without scrolling. */
  reportVisiblePage: (pageNumber: number) => void;
  /** Records which pages lie side by side, so that the next page is never one already shown. */
  reportPairing: (pairing: Pairing) => void;
  /** Records the zoom that fits, without ending the fit. */
  reportFitScale: (scale: number) => void;
  /** Multiplies the zoom. Returns false when that changes nothing. */
  zoomBy: (factor: number) => boolean;
  /** The element that `Pages` scrolls, for the shortcuts. */
  scrollAreaRef: MutableRefObject<HTMLElement | null>;
  /** The element that full screen shows. */
  registerFrame: (frame: HTMLElement | null) => void;
  searchResults: SearchResults;
  /** The match to bring on screen. */
  reveal: Reveal | undefined;
  /** Changes every time the search box should take the focus. */
  searchFocusRequest: number;
  /** Records that a control is on the page. Returns the clean-up. */
  registerControl: (name: ControlName) => () => void;
  hasControl: (name: ControlName) => boolean;
  getFileName: () => Promise<string>;
  reportPageError: (error: Error, pageNumber: number) => void;
};

export const RxPdfContext = createContext<RxPdfContextValue | null>(null);

/** Whether the surrounding `Frame` has its shortcuts on. */
export const ShortcutsContext = createContext(false);

export const RxPdfInternalsContext = createContext<RxPdfInternals | null>(null);
