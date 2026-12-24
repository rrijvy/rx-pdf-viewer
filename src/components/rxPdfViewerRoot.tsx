import "../styles.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FC } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import pdfjsLib from "../pdf";
import { RxPdfContext, RxPdfInternalsContext } from "../context/rxPdfContext";
import type { ControlName, RxPdfInternals } from "../context/rxPdfContext";
import { resolveDestination } from "../helpers/destination";
import type { PagePoint } from "../helpers/destination";
import { toDocumentParameters } from "../helpers/documentSource";
import { NO_PAIRING, rowOf } from "../helpers/layout";
import type { PageSize, Pairing } from "../helpers/layout";
import {
  MAX_SCALE,
  MIN_SCALE,
  clampPage,
  clampScale,
  nextScaleDown,
  nextScaleUp,
  normalizeRotation,
} from "../helpers/limits";
import { guessPageSizes, refinePageSizes } from "../helpers/pageSizes";
import useFileActions from "../hooks/useFileActions";
import useSearch from "../hooks/useSearch";
import type { Destination, FitMode, OutlineItem, RxPdfContextValue, RxPdfViewerProps } from "../types";

const RxPdfViewerRoot: FC<RxPdfViewerProps> = (props: RxPdfViewerProps) => {
  const {
    workerSrc,
    documentSrc,
    documentOptions,
    fileName,
    initialPage = 1,
    initialScale = 1,
    onDocumentLoad,
    onError,
    onPageError,
    children,
  } = props;

  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [pageSizes, setPageSizes] = useState<PageSize[]>([]);
  const [currentPage, setCurrentPage] = useState(() => clampPage(initialPage));
  const [scale, setScaleValue] = useState(() => (typeof initialScale === "string" ? 1 : clampScale(initialScale)));
  const [fit, setFitMode] = useState(() => (typeof initialScale === "string" ? initialScale : undefined));
  const [rotation, setRotationValue] = useState(0);
  const [jump, setJump] = useState<RxPdfInternals["jump"]>({ pageNumber: currentPage, id: 0 });
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [pairing, setPairing] = useState(NO_PAIRING);
  const [outline, setOutline] = useState<OutlineItem[]>();
  const [passwordRequest, setPasswordRequest] = useState<RxPdfContextValue["passwordRequest"]>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const totalPages = pageSizes.length;

  // The actions read and write this, so that several in a row all count before React renders again.
  const live = useRef({
    page: currentPage,
    scale,
    rotation: 0,
    total: 0,
    pairing: NO_PAIRING,
    pdf: undefined as PDFDocumentProxy | undefined,
    frame: null as HTMLElement | null,
  });
  const scrollAreaRef = useRef<HTMLElement | null>(null);

  // Read when needed, so that changing one of these alone does not reload the document.
  const latestRef = useRef({ documentOptions, initialPage, onDocumentLoad, onError, onPageError });
  useEffect(() => {
    latestRef.current = { documentOptions, initialPage, onDocumentLoad, onError, onPageError };
  });

  const reportVisiblePage = useCallback((pageNumber: number) => {
    live.current.page = pageNumber;
    setCurrentPage(pageNumber);
  }, []);

  const controlsRef = useRef<ControlName[]>([]);
  const registerControl = useCallback((name: ControlName) => {
    controlsRef.current.push(name);
    return () => {
      controlsRef.current.splice(controlsRef.current.indexOf(name), 1);
    };
  }, []);
  const hasControl = useCallback((name: ControlName) => controlsRef.current.includes(name), []);

  const { search, actions, results, reveal, focusRequest } = useSearch({ pdf, live, reportVisiblePage });
  const { openSearch, closeSearch, setSearch, nextMatch, previousMatch } = actions;

  // Two URL objects with the same address are the same document.
  const documentKey = documentSrc instanceof URL ? documentSrc.href : documentSrc;

  const { download, print, cancelPrint, printProgress, getFileName } = useFileActions({
    pdf,
    documentSrc: documentKey,
    fileName,
    onError,
  });

  const answerPasswordRef = useRef<((password: string) => void) | undefined>(undefined);
  const submitPassword = useCallback((password: string) => {
    const answer = answerPasswordRef.current;
    if (!answer) return;
    answerPasswordRef.current = undefined;
    // It goes back to "wrong" if it is, so that a screen reader says so every time.
    setPasswordRequest("needed");
    answer(password);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | undefined;

    setIsLoading(true);
    setError(undefined);
    closeSearch();
    reportVisiblePage(clampPage(latestRef.current.initialPage));

    (async () => {
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
        loadingTask = pdfjsLib.getDocument(toDocumentParameters(documentKey, latestRef.current.documentOptions));
        // Waiting for a password that nobody can type would load forever.
        if (hasControl("password"))
          loadingTask.onPassword = (answer: (password: string) => void, reason: number) => {
            if (cancelled) return;
            answerPasswordRef.current = answer;
            setPasswordRequest(reason === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD ? "wrong" : "needed");
          };
        const document = await loadingTask.promise;
        const sizes = await guessPageSizes(document);
        if (cancelled) return;

        live.current.total = document.numPages;
        live.current.pdf = document;
        reportVisiblePage(clampPage(latestRef.current.initialPage, document.numPages));
        setPdf(document);
        setPageSizes(sizes);
        setPasswordRequest(undefined);
        setIsLoading(false);
        void refinePageSizes(document, sizes, () => cancelled, setPageSizes);
        latestRef.current.onDocumentLoad?.(document);
      } catch (cause) {
        if (cancelled) return;
        const failure = cause instanceof Error ? cause : new Error(String(cause));
        setError(failure);
        setPasswordRequest(undefined);
        setIsLoading(false);
        latestRef.current.onError?.(failure, "load");
      }
    })();

    return () => {
      cancelled = true;
      loadingTask?.destroy();
      live.current.total = 0;
      live.current.pdf = undefined;
      answerPasswordRef.current = undefined;
      setPasswordRequest(undefined);
      setPdf(undefined);
      setPageSizes([]);
    };
  }, [workerSrc, documentKey, reportVisiblePage, closeSearch, hasControl]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    const report = (items: OutlineItem[] | null) => !cancelled && setOutline(items ?? []);
    pdf.getOutline().then(
      (items) => report(items as OutlineItem[] | null),
      () => report([])
    );
    return () => {
      cancelled = true;
      setOutline(undefined);
    };
  }, [pdf]);

  const jumpTo = useCallback(
    (pageNumber: number, at?: PagePoint) => {
      if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > live.current.total) return;
      reportVisiblePage(pageNumber);
      setJump(({ id }) => ({ pageNumber, id: id + 1, at }));
    },
    [reportVisiblePage]
  );
  const goToPage = useCallback((pageNumber: number) => jumpTo(pageNumber), [jumpTo]);
  const nextPage = useCallback(() => goToPage(rowOf(live.current.page, live.current.pairing)[1] + 1), [goToPage]);
  const previousPage = useCallback(() => {
    const [first] = rowOf(live.current.page, live.current.pairing);
    if (first > 1) goToPage(rowOf(first - 1, live.current.pairing)[0]);
  }, [goToPage]);
  const goToDestination = useCallback(
    async (destination: Destination) => {
      const from = live.current.pdf;
      if (!from) return;
      // A broken link should do nothing, as in other viewers.
      const place = await resolveDestination(from, destination, live.current.rotation).catch(() => undefined);
      if (place && live.current.pdf === from) jumpTo(place.pageNumber, place.at);
    },
    [jumpTo]
  );

  const reportPairing = useCallback((value: Pairing) => {
    live.current.pairing = value;
    setPairing(value);
  }, []);
  const [firstShown, lastShown] = rowOf(currentPage, pairing);

  const reportFitScale = useCallback((value: number) => {
    live.current.scale = value;
    setScaleValue(value);
  }, []);
  const setScale = useCallback(
    (value: number) => {
      if (!(value >= MIN_SCALE && value <= MAX_SCALE)) return;
      setFitMode(undefined);
      reportFitScale(value);
    },
    [reportFitScale]
  );
  const setFit = useCallback(
    (value: FitMode) => {
      setFitMode(value);
      // Fitting a whole page is of no use if the screen stays between two pages.
      if (value === "page") goToPage(live.current.page);
    },
    [goToPage]
  );
  const zoomIn = useCallback(() => setScale(nextScaleUp(live.current.scale)), [setScale]);
  const zoomOut = useCallback(() => setScale(nextScaleDown(live.current.scale)), [setScale]);
  const resetScale = useCallback(() => setScale(1), [setScale]);
  const zoomBy = useCallback(
    (factor: number) => {
      const next = clampScale(live.current.scale * factor);
      if (next === live.current.scale) return false;
      setScale(next);
      return true;
    },
    [setScale]
  );
  const setRotation = useCallback((degrees: number) => {
    live.current.rotation = normalizeRotation(degrees);
    setRotationValue(live.current.rotation);
  }, []);
  const rotateLeft = useCallback(() => setRotation(live.current.rotation - 90), [setRotation]);
  const rotateRight = useCallback(() => setRotation(live.current.rotation + 90), [setRotation]);

  const registerFrame = useCallback((element: HTMLElement | null) => {
    live.current.frame = element;
    setFrame(element);
  }, []);
  const toggleFullScreen = useCallback(() => {
    const element = live.current.frame;
    if (!element || !document.fullscreenEnabled) return;
    const change = document.fullscreenElement === element ? document.exitFullscreen() : element.requestFullscreen();
    // The browser may refuse, for example without a click. Then nothing changes.
    change?.catch(() => {});
  }, []);
  useEffect(() => {
    const update = () => setIsFullScreen(!!frame && document.fullscreenElement === frame);
    update();
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, [frame]);
  const canFullScreen = !!frame && !!document.fullscreenEnabled;

  const reportPageError = useCallback((failure: Error, pageNumber: number) => {
    latestRef.current.onPageError?.(failure, pageNumber);
  }, []);

  const value = useMemo<RxPdfContextValue>(
    () => ({
      pdf,
      totalPages,
      currentPage,
      scale,
      fit,
      rotation,
      search,
      outline,
      printProgress,
      passwordRequest,
      isLoading,
      error,
      canGoNext: lastShown < totalPages,
      canGoPrevious: totalPages > 0 && firstShown > 1,
      canZoomIn: scale < MAX_SCALE,
      canZoomOut: scale > MIN_SCALE,
      goToPage,
      goToDestination,
      nextPage,
      previousPage,
      zoomIn,
      zoomOut,
      setScale,
      resetScale,
      setFit,
      setRotation,
      rotateLeft,
      rotateRight,
      isFullScreen,
      canFullScreen,
      toggleFullScreen,
      openSearch,
      closeSearch,
      setSearch,
      nextMatch,
      previousMatch,
      download,
      print,
      cancelPrint,
      submitPassword,
    }),
    [
      pdf,
      totalPages,
      currentPage,
      scale,
      fit,
      rotation,
      search,
      outline,
      printProgress,
      passwordRequest,
      isLoading,
      error,
      firstShown,
      lastShown,
      goToPage,
      goToDestination,
      nextPage,
      previousPage,
      zoomIn,
      zoomOut,
      setScale,
      resetScale,
      setFit,
      setRotation,
      rotateLeft,
      rotateRight,
      isFullScreen,
      canFullScreen,
      toggleFullScreen,
      openSearch,
      closeSearch,
      setSearch,
      nextMatch,
      previousMatch,
      download,
      print,
      cancelPrint,
      submitPassword,
    ]
  );

  const internals = useMemo<RxPdfInternals>(
    () => ({
      pageSizes,
      jump,
      reportVisiblePage,
      reportPairing,
      reportFitScale,
      zoomBy,
      scrollAreaRef,
      registerFrame,
      searchResults: results,
      reveal,
      searchFocusRequest: focusRequest,
      registerControl,
      hasControl,
      getFileName,
      reportPageError,
    }),
    [
      pageSizes,
      jump,
      reportVisiblePage,
      reportPairing,
      reportFitScale,
      zoomBy,
      registerFrame,
      results,
      reveal,
      focusRequest,
      registerControl,
      hasControl,
      getFileName,
      reportPageError,
    ]
  );

  return (
    <RxPdfContext.Provider value={value}>
      <RxPdfInternalsContext.Provider value={internals}>{children}</RxPdfInternalsContext.Provider>
    </RxPdfContext.Provider>
  );
};

export default RxPdfViewerRoot;
