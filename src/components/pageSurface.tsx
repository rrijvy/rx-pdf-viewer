import { useEffect, useRef, useState } from "react";
import type { CSSProperties, FC } from "react";
import pdfjsLib from "../pdf";
import { displaySize } from "../helpers/layout";
import { steadySelection } from "../helpers/textSelection";
import useInternals from "../hooks/useInternals";
import usePageCanvas from "../hooks/usePageCanvas";
import useRxPdf from "../hooks/useRxPdf";
import PageLinks from "./pageLinks";
import SearchHighlights from "./searchHighlights";

type PageSurfaceProps = { pageNumber: number; className?: string; style?: CSSProperties };

/** One page: its picture, with selectable text on top. */
const PageSurface: FC<PageSurfaceProps> = ({ pageNumber, className, style }) => {
  const { pdf, scale, rotation } = useRxPdf();
  const { pageSizes, reportPageError } = useInternals();

  const pictureRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [textElements, setTextElements] = useState<HTMLElement[]>();
  const state = usePageCanvas(pictureRef, { pageNumber, scale, onError: reportPageError });

  // Zooming only changes `--scale-factor`, so the text is not rebuilt and a selection survives.
  useEffect(() => {
    const container = textRef.current;
    if (!pdf || !container) return;

    let cancelled = false;
    let stopSteadying: (() => void) | undefined;
    let textLayer: InstanceType<typeof pdfjsLib.TextLayer> | undefined;

    (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        const textContentSource = await page.getTextContent();
        if (cancelled) return;

        const viewport = page.getViewport({ scale: 1, rotation: (page.rotate + rotation) % 360 });
        container.style.setProperty("--user-unit", viewport.userUnit.toString());
        pdfjsLib.setLayerDimensions(container, viewport);
        textLayer = new pdfjsLib.TextLayer({ textContentSource, container, viewport });
        await textLayer.render();
        if (cancelled) return;
        stopSteadying = steadySelection(container);
        setTextElements(textLayer.textDivs);
      } catch {
        // The picture reports a broken page. Without its text, a page can still be read.
      }
    })();

    return () => {
      cancelled = true;
      textLayer?.cancel();
      stopSteadying?.();
      container.replaceChildren();
      setTextElements(undefined);
    };
  }, [pdf, pageNumber, rotation]);

  return (
    <div
      className={className ?? "rx-pdf-page"}
      style={{ position: "relative", ...displaySize(pageSizes[pageNumber - 1], scale, rotation), ...style }}
      role="region"
      aria-label={`Page ${pageNumber}`}
      data-page-number={pageNumber}
      data-state={state}
    >
      <div className="rx-pdf-page-picture" ref={pictureRef} />
      <SearchHighlights pageNumber={pageNumber} textElements={textElements} pageRef={pictureRef} />
      <div className="rx-pdf-text-layer" ref={textRef} style={{ "--scale-factor": scale } as CSSProperties} />
      <PageLinks pageNumber={pageNumber} />
    </div>
  );
};

export default PageSurface;
