import { FC, useEffect, useRef } from "react";
import useRxPdf from "../../hooks/useRxPdf";
import { ThumbnailsSlotProps } from "../../types";
import SlotHost from "./slot";

/** A strip of clickable page previews. Clicking one jumps to that page. */
const Thumbnails: FC<ThumbnailsSlotProps> = (props: ThumbnailsSlotProps) => {
  const { container, className, style, scale = 0.18, hidePageNumbers } = props;
  const { pdf, totalPages, currentPage, goToPage } = useRxPdf();

  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    if (!pdf || totalPages === 0) return;

    let cancelled = false;

    (async () => {
      for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
        if (cancelled) return;
        const canvas = canvasRefs.current[pageNumber - 1];
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) continue;

        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        try {
          await page.render({ canvasContext: ctx, viewport }).promise;
        } catch {
          return; // cancelled
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pdf, totalPages, scale]);

  return (
    <SlotHost container={container}>
      <div className={className ?? "pdf-list-wrapper"} style={style}>
        {Array.from({ length: totalPages }, (_, index) => {
          const pageNumber = index + 1;
          const isCurrent = pageNumber === currentPage;
          return (
            <div key={pageNumber}>
              <canvas
                className={isCurrent ? "pdf-list-item pdf-list-item-active" : "pdf-list-item"}
                ref={(element) => (canvasRefs.current[index] = element)}
                onClick={() => goToPage(pageNumber)}
              />
              {!hidePageNumbers && <div className="pdf-list-item-page-number">{pageNumber}</div>}
            </div>
          );
        })}
      </div>
    </SlotHost>
  );
};

export default Thumbnails;
