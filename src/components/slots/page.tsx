import { FC, useEffect, useRef } from "react";
import { RenderTask } from "pdfjs-dist";
import pdfjsLib from "../../pdf";
import useRxPdf from "../../hooks/useRxPdf";
import { PageSlotProps } from "../../types";
import SlotHost from "./slot";

const Page: FC<PageSlotProps> = (props: PageSlotProps) => {
  const { container, className, style, pageNumber } = props;
  const { pdf, currentPage, scale, setRendering } = useRxPdf();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const renderTaskRef = useRef<RenderTask>();
  const textLayerTaskRef = useRef<InstanceType<typeof pdfjsLib.TextLayer>>();

  const targetPage = pageNumber ?? currentPage;

  useEffect(() => {
    if (!pdf) return;

    let cancelled = false;

    (async () => {
      const canvas = canvasRef.current;
      const textLayerDiv = textLayerRef.current;
      if (!canvas || !textLayerDiv) return;

      setRendering(true);

      try {
        const page = await pdf.getPage(targetPage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        textLayerTaskRef.current?.cancel();
        textLayerDiv.replaceChildren();
        textLayerDiv.style.setProperty("--scale-factor", scale.toString());
        pdfjsLib.setLayerDimensions(textLayerDiv, viewport);

        renderTaskRef.current?.cancel();
        const renderTask = page.render({ canvas, viewport });
        renderTaskRef.current = renderTask;
        await renderTask.promise;
        if (cancelled) return;

        const textContentSource = await page.getTextContent();
        if (cancelled) return;

        const textLayer = new pdfjsLib.TextLayer({
          textContentSource,
          container: textLayerDiv,
          viewport,
        });
        textLayerTaskRef.current = textLayer;
        await textLayer.render();
      } catch {
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      textLayerTaskRef.current?.cancel();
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
