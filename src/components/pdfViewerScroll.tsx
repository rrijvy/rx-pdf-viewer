import { FC, useEffect, useRef } from "react";
import { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import { PdfViewerProps } from "../types";
import ControlHelper from "../helpers/controlHelpers";
import pdfjsLib, { toDocumentInitParameters } from "../pdf";

// Types as PdfViewerProps for workerSrc/documentSrc, but this is a thumbnail-only
// rail with no toolbar — documentName/showToolbar don't apply here and are ignored.
const PdfViewerScroll: FC<PdfViewerProps> = (props) => {
  const pdfPagesWrapper = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<PDFDocumentProxy>();
  const loadingTaskRef = useRef<PDFDocumentLoadingTask>();
  const controlHelperRef = useRef<ControlHelper>();

  useEffect(() => {
    (async () => {
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = props.workerSrc;
        const loadingTask = pdfjsLib.getDocument(toDocumentInitParameters(props.documentSrc));
        loadingTaskRef.current = loadingTask;
        pdfRef.current = await loadingTask.promise;
        controlHelperRef.current = new ControlHelper();
        controlHelperRef.current.TotalPages = pdfRef.current.numPages;
        renderPageList();
      } catch (err) {
        // "Loading aborted" comes from this effect's own cleanup destroying a
        // task that's still mid-setup (unmount, or documentSrc/workerSrc
        // changing again quickly) — an intentional cancellation, not a real
        // failure. See the matching catch in useRxPdfViewer.ts for both this
        // exclusion and why the rest of this catch needs to exist at all.
        if (err instanceof Error && err.message === "Loading aborted") return;
        console.error(err);
        props.onError?.(err instanceof Error ? err : new Error(String(err)));
      }
    })();

    return () => {
      loadingTaskRef.current?.destroy();
    };
  }, [props.documentSrc, props.workerSrc]);

  const renderPageList = () => {
    if (pdfRef.current && pdfPagesWrapper.current && controlHelperRef.current) {
      pdfPagesWrapper.current.replaceChildren();
      for (let i = 1; i <= controlHelperRef.current.TotalPages; i++) {
        const newCanvas = document.createElement("canvas");
        const newDiv = document.createElement("div");
        newDiv.innerHTML = i.toString();
        newDiv.classList.add("pb");
        newCanvas.classList.add("pdf-list-item");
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

  return <div className="pdf-list-wrapper" ref={pdfPagesWrapper}></div>;
};

export default PdfViewerScroll;
