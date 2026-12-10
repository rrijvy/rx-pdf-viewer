import { FC, useEffect, useRef } from "react";
import { RenderTask } from "pdfjs-dist";
import pdfjsLib from "../../pdf";
import useRxPdf from "../../hooks/useRxPdf";
import { PageSlotProps } from "../../types";
import SlotHost from "./slot";

/**
 * Paints a page onto a canvas with a selectable text layer on top.
 * Follows the current page unless `pageNumber` pins it to one page.
 */
const Page: FC<PageSlotProps> = (props: PageSlotProps) => {
  const { container, className, style, pageNumber } = props;
  const { pdf, currentPage, scale, setRendering } = useRxPdf();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<RenderTask>();

  const targetPage = pageNumber ?? currentPage;

  useEffect(() => {
    if (!pdf) return;

    let cancelled = false;

    (async () => {
      const canvas = canvasRef.current;
      const textLayer = textLayerRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !textLayer || !ctx) return;

      setRendering(true);

      try {
        const page = await pdf.getPage(targetPage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Clear the previous page's text nodes, otherwise they pile up.
        textLayer.replaceChildren();
        textLayer.style.setProperty("--scale-factor", scale.toString());
        textLayer.style.width = `${viewport.width}px`;
        textLayer.style.height = `${viewport.height}px`;

        renderTaskRef.current?.cancel();
        const renderTask = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = renderTask;
        await renderTask.promise;
        if (cancelled) return;

        const textContent = await page.getTextContent();
        if (cancelled) return;

        await pdfjsLib.renderTextLayer({
          textContentSource: textContent,
          container: textLayer,
          viewport,
          textDivs: [],
        }).promise;
      } catch {
        // A cancelled render throws; nothing to report.
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [pdf, targetPage, scale, setRendering]);

  return (
    <SlotHost container={container}>
      <div className={className ?? "rx-pdf-page"} style={style}>
        <canvas ref={canvasRef} />
        <div className="textLayer" ref={textLayerRef} />
      </div>
    </SlotHost>
  );
};

export default Page;
