import "pdfjs-dist/web/pdf_viewer.css";
import "../styles.css";
import { FC, useEffect, useRef, useState } from "react";
import { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { PdfViewerScrollProps } from "../types";
import pdfjsLib from "../pdf";
import { toDocumentParameters } from "../helpers/documentSource";

const PdfViewerScroll: FC<PdfViewerScrollProps> = (props: PdfViewerScrollProps) => {
  const { workerSrc, documentSrc, scale = 1 } = props;

  const pdfRef = useRef<PDFDocumentProxy>();
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const textLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const renderTasksRef = useRef<(RenderTask | undefined)[]>([]);

  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | undefined;

    (async () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
      loadingTask = pdfjsLib.getDocument(toDocumentParameters(documentSrc));
      const pdf = await loadingTask.promise;
      if (cancelled) return;

      pdfRef.current = pdf;
      setTotalPages(pdf.numPages);
    })();

    return () => {
      cancelled = true;
      renderTasksRef.current.forEach((task) => task?.cancel());
      renderTasksRef.current = [];
      loadingTask?.destroy();
      pdfRef.current = undefined;
      setTotalPages(0);
    };
  }, [workerSrc, documentSrc]);

  useEffect(() => {
    const pdf = pdfRef.current;
    if (!pdf || totalPages === 0) return;

    let cancelled = false;

    const renderPage = async (pageNumber: number) => {
      const canvas = canvasRefs.current[pageNumber - 1];
      const textLayer = textLayerRefs.current[pageNumber - 1];
      if (!canvas || !textLayer) return;

      const page = await pdf.getPage(pageNumber);
      if (cancelled) return;

      const viewport = page.getViewport({ scale });
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      textLayer.replaceChildren();
      textLayer.style.setProperty("--scale-factor", scale.toString());
      pdfjsLib.setLayerDimensions(textLayer, viewport);

      const renderTask = page.render({ canvas, viewport });
      renderTasksRef.current[pageNumber - 1] = renderTask;

      try {
        await renderTask.promise;
      } catch {
        return;
      }
      if (cancelled) return;

      const textContentSource = await page.getTextContent();
      if (cancelled) return;

      await new pdfjsLib.TextLayer({
        textContentSource,
        container: textLayer,
        viewport,
      }).render();
    };

    (async () => {
      for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
        if (cancelled) return;
        await renderPage(pageNumber);
      }
    })();

    return () => {
      cancelled = true;
      renderTasksRef.current.forEach((task) => task?.cancel());
    };
  }, [totalPages, scale]);

  return (
    <div className="pdf-scroll-wrapper">
      {Array.from({ length: totalPages }, (_, index) => (
        <div className="pdf-scroll-page" key={index}>
          <div className="pdf-scroll-page-canvas">
            <canvas ref={(el) => (canvasRefs.current[index] = el)} />
            <div className="textLayer" ref={(el) => (textLayerRefs.current[index] = el)} />
          </div>
          <div className="pdf-scroll-page-number">{index + 1}</div>
        </div>
      ))}
    </div>
  );
};

export default PdfViewerScroll;
