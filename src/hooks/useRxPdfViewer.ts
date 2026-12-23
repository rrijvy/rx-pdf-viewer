import pdfjsLib, { toDocumentInitParameters } from "../pdf";
import ControlHelper, { RenderCallback } from "../helpers/controlHelpers";
import { useEffect, useRef } from "react";
import { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { PdfViewerHookParams } from "../types";

const toError = (value: unknown): Error => (value instanceof Error ? value : new Error(String(value)));

const useRxPdfViewer = (params: PdfViewerHookParams) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayeyRef = useRef<HTMLDivElement>(null);
  const pdfPagesWrapper = useRef<HTMLDivElement>(null);

  const pageNoInputRef = useRef<HTMLInputElement>(null);

  const totalPagesRef = useRef<HTMLParagraphElement>(null);
  const pageControlRef = useRef<HTMLDivElement>(null);
  const zoomControlRef = useRef<HTMLDivElement>(null);
  const zoomLevelRef = useRef<HTMLSpanElement>(null);

  const renderTaskRef = useRef<RenderTask>();

  // Kept current on every render so renderPage's catch block (a closure fixed
  // at the ControlHelper it's constructed with, on the first render only —
  // see the controlHelperRef comment below) always calls the consumer's
  // latest onError, not whichever one happened to exist on mount.
  const onErrorRef = useRef(params.onError);
  onErrorRef.current = params.onError;

  const renderPage: RenderCallback = (pageNum: number, zoomLevel?: number) => {
    if (!controlHelperRef.current) return;

    controlHelperRef.current.IsPageRendering = true;
    renderTaskRef.current?.cancel();

    // Every exit below must call stopRendering(), or IsPageRendering gets
    // stuck true and silently blocks all future navigation/zoom — except the
    // RenderingCancelledException branch, which means a *newer* renderPage
    // call already superseded this one and owns clearing the flag itself.
    const stopRendering = () => {
      if (controlHelperRef.current) {
        controlHelperRef.current.IsPageRendering = false;
      }
    };

    if (!pdfRef.current || !canvasRef.current) {
      stopRendering();
      return;
    }

    let scale = zoomLevel || 1,
      canvas = canvasRef.current,
      ctx = canvasRef.current?.getContext("2d");

    pdfRef.current.getPage(pageNum).then((page) => {
      if (!ctx || !textLayeyRef.current) {
        stopRendering();
        return;
      }

      // pdfjs-dist's TextLayer only appends, so without this every page/zoom
      // change would stack its text on top of the previous one's.
      textLayeyRef.current.replaceChildren();
      textLayeyRef.current.setAttribute("class", "textLayer");
      textLayeyRef.current.style.setProperty("--scale-factor", scale.toString());

      if (zoomLevelRef.current && zoomLevel) {
        zoomLevelRef.current.innerHTML = zoomLevel.toString();
      }

      if (pageNoInputRef.current) {
        pageNoInputRef.current.value = pageNum.toString();
      }

      let viewport = page.getViewport({ scale: scale });
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      let renderContext = {
        canvasContext: ctx,
        canvas: canvas,
        viewport: viewport,
      };

      const renderTask = page.render(renderContext);
      renderTaskRef.current = renderTask;
      renderTask.promise
        .then(() => page.getTextContent())
        .then((textContent) => {
          // A newer render (e.g. a thumbnail click) took over while the text was
          // loading. It owns the text layer and IsPageRendering now.
          if (renderTaskRef.current !== renderTask) return;
          if (!textLayeyRef.current) {
            stopRendering();
            return;
          }
          new pdfjsLib.TextLayer({
            textContentSource: textContent,
            container: textLayeyRef.current,
            viewport: viewport,
          })
            .render()
            .then(stopRendering);
        })
        .catch((err) => {
          if (err?.name === "RenderingCancelledException") return;
          console.error(err);
          onErrorRef.current?.(toError(err));
          stopRendering();
        });
    });
  };

  const pdfRef = useRef<PDFDocumentProxy>();
  const loadingTaskRef = useRef<PDFDocumentLoadingTask>();
  const controlHelperRef = useRef<ControlHelper>(new ControlHelper(renderPage));

  useEffect(() => {
    (async (params: PdfViewerHookParams) => {
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = params.workerSrc;
        const loadingTask = pdfjsLib.getDocument(toDocumentInitParameters(params.documentSrc));
        loadingTaskRef.current = loadingTask;
        pdfRef.current = await loadingTask.promise;
        // Reset the *existing* instance in place rather than assigning a new
        // one to controlHelperRef.current: the hook's return value below is
        // evaluated once at initial render (before this effect ever runs), so
        // NavigationControl/ZoomControl close over that first instance for the
        // component's whole lifetime — nothing here triggers a re-render that
        // would hand them a replacement. Swapping the instance orphans their
        // copy, permanently stuck at the constructor's TotalPages=1 default, so
        // every bounds check (`CurrentPageNumber < TotalPages`) silently blocks
        // Next/Previous/JumpToPage for any real multi-page document.
        controlHelperRef.current.Reset();
        // TotalPages must be set unconditionally: renderPageList()'s loop bound
        // and every ControlHelper navigation guard depend on it regardless of
        // whether the toolbar (and therefore totalPagesRef) exists at all.
        controlHelperRef.current.TotalPages = pdfRef.current.numPages;

        if (totalPagesRef.current) {
          totalPagesRef.current.innerHTML = pdfRef.current.numPages.toString();
        }
        renderPage(controlHelperRef.current.CurrentPageNumber, controlHelperRef.current.CurrentScaleValue);
        renderPageList();
      } catch (err) {
        // This effect's own cleanup below calls loadingTaskRef.current?.destroy()
        // on unmount or a newer documentSrc/workerSrc superseding this load —
        // if that destroy() lands mid-setup, pdfjs-dist throws a plain
        // "Loading aborted" Error. That's an intentional cancellation, not a
        // real failure, so it's excluded the same way RenderingCancelledException
        // is excluded in renderPage's catch above (confirmed against pdfjs-dist's
        // own source: this exact string, thrown only from a destroyed task).
        if (err instanceof Error && err.message === "Loading aborted") return;
        // Previously uncaught otherwise: a bad URL, a corrupt file, a
        // password-protected PDF, or a network failure would throw here with
        // zero signal to the consumer — and on a failed *switch* specifically,
        // everything below this point (including the Reset() above) never
        // runs, so the component keeps silently showing whichever document
        // loaded last.
        console.error(err);
        onErrorRef.current?.(toError(err));
      }
    })(params);

    return () => {
      renderTaskRef.current?.cancel();
      loadingTaskRef.current?.destroy();
    };
  }, [params.documentSrc, params.workerSrc]);

  const renderPageList = () => {
    if (pdfRef.current && pdfPagesWrapper.current && controlHelperRef.current) {
      pdfPagesWrapper.current.replaceChildren();
      for (let i = 1; i <= controlHelperRef.current.TotalPages; i++) {
        const newCanvas = document.createElement("canvas");
        const newDiv = document.createElement("div");
        newDiv.innerHTML = i.toString();
        newDiv.classList.add("pb");
        newCanvas.classList.add("pdf-list-item");
        newCanvas.addEventListener("click", () => {
          renderPage(i, controlHelperRef.current?.CurrentScaleValue);
          if (controlHelperRef.current) {
            controlHelperRef.current.CurrentPageNumber = i;
          }
        });
        let scale = 0.18,
          canvas = newCanvas,
          ctx = newCanvas?.getContext("2d");
        pdfRef.current.getPage(i).then((page) => {
          if (!ctx) return;
          let viewport = page.getViewport({ scale: scale });
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          let renderContext = {
            canvasContext: ctx,
            canvas: canvas,
            viewport: viewport,
          };
          page.render(renderContext);
        });
        pdfPagesWrapper.current.appendChild(newCanvas);
        pdfPagesWrapper.current.appendChild(newDiv);
      }
    }
  };

  return {
    pdfControls: controlHelperRef.current,
    refs: {
      canvas: canvasRef,
      textLayer: textLayeyRef,
      pdfPagesWrapper: pdfPagesWrapper,
      totalPages: totalPagesRef,
      pageNoInput: pageNoInputRef,
      pageControl: pageControlRef,
      zoomControl: zoomControlRef,
      zoomLevel: zoomLevelRef,
    },
  };
};

export default useRxPdfViewer;
