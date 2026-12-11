import "pdfjs-dist/web/pdf_viewer.css";
import "../styles.css";
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import pdfjsLib from "../pdf";
import ControlHelper from "../helpers/controlHelpers";
import { toDocumentParameters } from "../helpers/documentSource";
import { RxPdfContext } from "../context/rxPdfContext";
import { RxPdfContextValue, RxPdfViewerProps } from "../types";

const RxPdfViewerRoot: FC<RxPdfViewerProps> = (props: RxPdfViewerProps) => {
  const { workerSrc, documentSrc, initialPage = 1, initialScale = 1, onDocumentLoad, onError, children } = props;

  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [scale, setScaleValue] = useState(initialScale);
  const [isRendering, setIsRendering] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error>();

  const controlsRef = useRef<ControlHelper>();
  if (!controlsRef.current) {
    const controls = new ControlHelper((pageNumber, zoomLevel) => {
      setCurrentPage(pageNumber);
      if (zoomLevel !== undefined) setScaleValue(zoomLevel);
    });
    controls.CurrentPageNumber = initialPage;
    controls.CurrentScaleValue = initialScale;
    controlsRef.current = controls;
  }
  const controls = controlsRef.current;

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | undefined;

    setIsLoading(true);
    setError(undefined);

    (async () => {
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
        loadingTask = pdfjsLib.getDocument(toDocumentParameters(documentSrc));
        const document = await loadingTask.promise;
        if (cancelled) return;

        controls.TotalPages = document.numPages;
        setPdf(document);
        setTotalPages(document.numPages);
        setIsLoading(false);
        onDocumentLoad?.(document);
      } catch (cause) {
        if (cancelled) return;
        const failure = cause instanceof Error ? cause : new Error(String(cause));
        setError(failure);
        setIsLoading(false);
        onError?.(failure);
      }
    })();

    return () => {
      cancelled = true;
      loadingTask?.destroy();
      setPdf(undefined);
      setTotalPages(0);
    };

  }, [workerSrc, documentSrc]);

  const setRendering = useCallback(
    (value: boolean) => {
      controls.IsPageRendering = value;
      setIsRendering(value);
    },
    [controls]
  );

  const goToPage = useCallback((pageNumber: number) => controls.JumpToPage(pageNumber), [controls]);
  const nextPage = useCallback(() => controls.RenderNextPage(), [controls]);
  const previousPage = useCallback(() => controls.RenderPreviousPage(), [controls]);
  const zoomIn = useCallback(() => controls.ZoomIn(), [controls]);
  const zoomOut = useCallback(() => controls.ZoomOut(), [controls]);
  const setScale = useCallback((value: number) => controls.SetScale(value), [controls]);
  const resetScale = useCallback(() => controls.ResetScale(), [controls]);

  const value = useMemo<RxPdfContextValue>(
    () => ({
      pdf,
      totalPages,
      currentPage,
      scale,
      isRendering,
      isLoading,
      error,
      canGoNext: !isRendering && currentPage < totalPages,
      canGoPrevious: !isRendering && currentPage > 1,
      canZoomIn: !isRendering && scale <= 5,
      canZoomOut: !isRendering && scale > 0.5,
      goToPage,
      nextPage,
      previousPage,
      zoomIn,
      zoomOut,
      setScale,
      resetScale,
      setRendering,
    }),
    [
      pdf,
      totalPages,
      currentPage,
      scale,
      isRendering,
      isLoading,
      error,
      goToPage,
      nextPage,
      previousPage,
      zoomIn,
      zoomOut,
      setScale,
      resetScale,
      setRendering,
    ]
  );

  return <RxPdfContext.Provider value={value}>{children}</RxPdfContext.Provider>;
};

export default RxPdfViewerRoot;
