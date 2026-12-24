import { useEffect, useRef } from "react";
import type { FC } from "react";
import { displaySize } from "../../helpers/layout";
import useInternals from "../../hooks/useInternals";
import useOnScreen from "../../hooks/useOnScreen";
import usePageCanvas from "../../hooks/usePageCanvas";
import useRxPdf from "../../hooks/useRxPdf";
import type { ThumbnailsSlotProps } from "../../types";
import SlotHost from "./slot";

type ThumbnailProps = { pageNumber: number; scale: number; hidePageNumber?: boolean };

const Thumbnail: FC<ThumbnailProps> = ({ pageNumber, scale, hidePageNumber }) => {
  const { currentPage, rotation, goToPage } = useRxPdf();
  const { pageSizes } = useInternals();

  const pictureRef = useRef<HTMLSpanElement>(null);
  usePageCanvas(pictureRef, { pageNumber, scale, enabled: useOnScreen(pictureRef) });

  return (
    <button
      className="rx-pdf-thumbnail"
      type="button"
      aria-label={`Go to page ${pageNumber}`}
      aria-current={pageNumber === currentPage ? "page" : undefined}
      onClick={() => goToPage(pageNumber)}
    >
      <span
        className="rx-pdf-thumbnail-picture"
        ref={pictureRef}
        style={displaySize(pageSizes[pageNumber - 1], scale, rotation)}
      />
      {!hidePageNumber && <span className="rx-pdf-thumbnail-number">{pageNumber}</span>}
    </button>
  );
};

const Thumbnails: FC<ThumbnailsSlotProps> = (props: ThumbnailsSlotProps) => {
  const { container, className, style, scale = 0.18, hidePageNumbers } = props;
  const { totalPages, currentPage } = useRxPdf();
  const listRef = useRef<HTMLDivElement>(null);

  // Not `scrollIntoView`, which would also scroll the host page.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector('[aria-current="page"]');
    if (!list || !current) return;
    const outer = list.getBoundingClientRect();
    const inner = current.getBoundingClientRect();
    if (inner.top < outer.top) list.scrollTop -= outer.top - inner.top;
    else if (inner.bottom > outer.bottom) list.scrollTop += inner.bottom - outer.bottom;
  }, [currentPage, totalPages]);

  return (
    <SlotHost container={container}>
      <div className={className ?? "rx-pdf-thumbnails"} style={style} ref={listRef}>
        {Array.from({ length: totalPages }, (_, index) => (
          <Thumbnail key={index + 1} pageNumber={index + 1} scale={scale} hidePageNumber={hidePageNumbers} />
        ))}
      </div>
    </SlotHost>
  );
};

export default Thumbnails;
