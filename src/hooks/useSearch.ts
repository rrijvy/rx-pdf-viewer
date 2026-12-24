import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { findMatches, isBefore, readPageText } from "../helpers/searchText";
import type { PageText, TextMatch, TextPiece, TextPosition } from "../helpers/searchText";
import type { SearchOptions, SearchState } from "../types";

type PageRecord = { page: PDFPageProxy; text: PageText };

type Place = { pageNumber: number; index: number };

export type SearchResults = { matches: Map<number, TextMatch[]>; current?: Place; isSearching: boolean };

/** A place to bring on screen, as fractions of the page as it is shown. `id` changes on every request. */
export type Reveal = { pageNumber: number; x: number; y: number; id: number };

type Options = {
  pdf: PDFDocumentProxy | undefined;
  /** The page being read and the reader's rotation, always up to date. */
  live: MutableRefObject<{ page: number; rotation: number }>;
  reportVisiblePage: (pageNumber: number) => void;
};

// How long to search before letting the browser draw and react.
const SLICE = 50;

const nothing = (): SearchResults => ({ matches: new Map(), isSearching: false });

const pause = () => new Promise((resolve) => setTimeout(resolve));

/** Where on the page a position is, worked out from the PDF itself because the page may not be drawn. */
const locate = ({ page, text }: PageRecord, { piece, offset }: TextPosition, rotation: number) => {
  const viewport = page.getViewport({ scale: 1, rotation: (page.rotate + rotation) % 360 });
  const { str, transform = [1, 0, 0, 1, 0, 0], width = 0 } = text.pieces[piece];
  const [a, b, , , left, base] = transform as number[];
  const along = (width * offset) / (str.length || 1) / (Math.hypot(a, b) || 1);
  const [x, y] = viewport.convertToViewportPoint(left + a * along, base + b * along) as number[];
  return { x: x / viewport.width, y: y / viewport.height };
};

const useSearch = ({ pdf, live, reportVisiblePage }: Options) => {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<SearchOptions>({
    query: "",
    matchCase: false,
    wholeWord: false,
    highlightAll: true,
  });
  const [results, setResults] = useState(nothing);
  const [focusRequest, setFocusRequest] = useState(0);
  const [reveal, setReveal] = useState<Reveal>();

  // The actions read and write this, so that several in a row all count before React renders again.
  const foundRef = useRef(nothing());
  const recordsRef = useRef(new Map<number, PageRecord>());

  const publish = useCallback(() => setResults({ ...foundRef.current, matches: new Map(foundRef.current.matches) }), []);

  const goTo = useCallback(
    (place: Place) => {
      const record = recordsRef.current.get(place.pageNumber);
      const match = foundRef.current.matches.get(place.pageNumber)?.[place.index];
      if (!record || !match) return;
      foundRef.current.current = place;
      reportVisiblePage(place.pageNumber);
      const point = locate(record, match.start, live.current.rotation);
      setReveal((previous) => ({ ...point, pageNumber: place.pageNumber, id: (previous?.id ?? 0) + 1 }));
      publish();
    },
    [live, reportVisiblePage, publish]
  );

  useEffect(() => {
    recordsRef.current = new Map();
  }, [pdf]);

  const { query, matchCase, wholeWord } = options;

  useEffect(() => {
    if (!pdf || !isOpen || !query.trim()) {
      foundRef.current = nothing();
      setResults((previous) => (previous.matches.size || previous.isSearching ? nothing() : previous));
      return;
    }

    let cancelled = false;
    const records = recordsRef.current;

    // Typing more letters should stay on the same match while it still fits.
    const before = foundRef.current.current;
    const firstPage = live.current.page;
    const from =
      before?.pageNumber === firstPage ? foundRef.current.matches.get(firstPage)?.[before.index]?.start : undefined;

    const found: SearchResults = { matches: new Map(), isSearching: true };
    foundRef.current = found;
    // The old matches stay visible until there are new ones, so that typing does not flicker.
    setResults((previous) => ({ ...previous, isSearching: true }));

    const read = async (pageNumber: number) => {
      const known = records.get(pageNumber);
      if (known) return known;
      const page = await pdf.getPage(pageNumber);
      const { items } = await page.getTextContent();
      const record = { page, text: readPageText(items.filter((item) => "str" in item) as TextPiece[]) };
      records.set(pageNumber, record);
      return record;
    };

    (async () => {
      let sliceStart = performance.now();
      for (let step = 0; step < pdf.numPages; step++) {
        const pageNumber = ((firstPage - 1 + step) % pdf.numPages) + 1;
        try {
          const { text } = await read(pageNumber);
          if (cancelled) return;
          const matches = findMatches(text, query, { matchCase, wholeWord });
          if (matches.length) found.matches.set(pageNumber, matches);
          if (matches.length && !found.current) {
            const index = step === 0 && from ? matches.findIndex(({ start }) => !isBefore(start, from)) : 0;
            if (index !== -1) goTo({ pageNumber, index });
          }
        } catch {
          // The other pages can still be searched. Drawing the page reports what is wrong with it.
        }
        if (performance.now() - sliceStart > SLICE) {
          if (!cancelled) publish();
          await pause();
          sliceStart = performance.now();
        }
        if (cancelled) return;
      }
      found.isSearching = false;
      if (!found.current && found.matches.size) goTo({ pageNumber: firstPage, index: 0 });
      else publish();
    })();

    return () => {
      cancelled = true;
    };
  }, [pdf, isOpen, query, matchCase, wholeWord, live, goTo, publish]);

  const move = useCallback(
    (step: 1 | -1) => {
      const { matches, current } = foundRef.current;
      if (!current) return;
      const index = current.index + step;
      if (matches.get(current.pageNumber)?.[index]) {
        goTo({ pageNumber: current.pageNumber, index });
        return;
      }
      const pages = [...matches.keys()].sort((a, b) => a - b);
      const pageNumber = pages[(pages.indexOf(current.pageNumber) + step + pages.length) % pages.length];
      goTo({ pageNumber, index: step === 1 ? 0 : (matches.get(pageNumber)?.length ?? 1) - 1 });
    },
    [goTo]
  );
  const nextMatch = useCallback(() => move(1), [move]);
  const previousMatch = useCallback(() => move(-1), [move]);

  const openSearch = useCallback(() => {
    setIsOpen(true);
    setFocusRequest((id) => id + 1);
  }, []);
  const closeSearch = useCallback(() => setIsOpen(false), []);
  const setSearch = useCallback((changes: Partial<SearchOptions>) => {
    setOptions((previous) => ({ ...previous, ...changes }));
    if (changes.query !== undefined) setIsOpen(true);
  }, []);

  const search = useMemo<SearchState>(() => {
    const { matches, current, isSearching } = results;
    let totalMatches = 0;
    let currentMatch = current ? current.index + 1 : 0;
    matches.forEach(({ length }, pageNumber) => {
      totalMatches += length;
      if (current && pageNumber < current.pageNumber) currentMatch += length;
    });
    return { ...options, isOpen, isSearching, totalMatches, currentMatch };
  }, [options, isOpen, results]);

  return {
    actions: { openSearch, closeSearch, setSearch, nextMatch, previousMatch },
    search,
    results,
    reveal,
    focusRequest,
  };
};

export default useSearch;
