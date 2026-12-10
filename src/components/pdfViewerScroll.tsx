import "pdfjs-dist/web/pdf_viewer.css";
import "../styles.css";
import { FC, useEffect, useRef, useState } from "react";
import { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { PdfViewerProps } from "../types";
import pdfjsLib from "../pdf";

/**
 * Continuous scrolling viewer: every page is laid out in one column,
 * each page with its own canvas and its own selectable text layer.
 */
const PdfViewerScroll: FC<PdfViewerProps> = (props: PdfViewerProps) => {
  const { workerSrc, documentSrc, scale = 1 } = props;

  const pdfRef = useRef<PDFDocumentProxy>();
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const textLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const renderTasksRef = useRef<(RenderTask | undefined)[]>([]);

  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let loadedPdf: PDFDocumentProxy | undefined;

    (async () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
      const pdf = await pdfjsLib.getDocument(documentSrc).promise;
      if (cancelled) {
        pdf.destroy();
        return;
      }
      loadedPdf = pdf;
      pdfRef.current = pdf;
      setTotalPages(pdf.numPages);
    })();

    return () => {
      cancelled = true;
      renderTasksRef.current.forEach((task) => task?.cancel());
      renderTasksRef.current = [];
      loadedPdf?.destroy();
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
      const ctx = canvas?.getContext("2d");
      if (!canvas || !textLayer || !ctx) return;

      const page = await pdf.getPage(pageNumber);
      if (cancelled) return;

      const viewport = page.getViewport({ scale });
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      textLayer.replaceChildren();
      textLayer.style.setProperty("--scale-factor", scale.toString());
      textLayer.style.width = `${viewport.width}px`;
      textLayer.style.height = `${viewport.height}px`;

      const renderTask = page.render({ canvasContext: ctx, viewport });
      renderTasksRef.current[pageNumber - 1] = renderTask;

      try {
        await renderTask.promise;
      } catch {
        return; // cancelled render, nothing to do
      }
      if (cancelled) return;

      const textContent = await page.getTextContent();
      if (cancelled) return;

      await pdfjsLib.renderTextLayer({
        textContentSource: textContent,
        container: textLayer,
        viewport,
        textDivs: [],
      }).promise;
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
