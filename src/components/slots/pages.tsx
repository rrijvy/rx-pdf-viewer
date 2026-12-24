import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { FC } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { ShortcutsContext } from "../../context/rxPdfContext";
import { wheelZoomFactor } from "../../helpers/limits";
import {
  NO_PAIRING,
  PAGE_GAP,
  anchorAt,
  buildLayout,
  buildRows,
  fitScale,
  mostVisiblePage,
  pagesNear,
  pointOf,
  rowOf,
} from "../../helpers/layout";
import type { PagePoint } from "../../helpers/destination";
import type { Anchor } from "../../helpers/layout";
import useInternals from "../../hooks/useInternals";
import useRxPdf from "../../hooks/useRxPdf";
import type { PagesMode, PagesSlotProps } from "../../types";
import PageSurface from "../pageSurface";
import SlotHost from "./slot";

// React warns about layout effects during server rendering, where they do nothing.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

// Jumps further than this many screens are instant, because animating them only blurs past.
const SMOOTH_SCREENS = 3;
const SCROLL_END_DELAY = 200;

// A search match closer to the edge than this is brought further in.
const REVEAL_MARGIN = 80;

const prefersReducedMotion = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const sameNumbers = (a: number[], b: number[]) => a.length === b.length && a.every((value, index) => value === b[index]);

const Pages: FC<PagesSlotProps> = (props: PagesSlotProps) => {
  const { container, className, style, mode = "scroll", twoPages = false, coverPage = false } = props;
  const { pdf, totalPages, currentPage, scale, fit, rotation } = useRxPdf();
  const { pageSizes, jump, reportVisiblePage, reportPairing, reportFitScale, zoomBy, scrollAreaRef, reveal } =
    useInternals();
  const shortcuts = useContext(ShortcutsContext);

  const areaRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [mounted, setMounted] = useState<number[]>([]);

  useBrowserLayoutEffect(() => {
    reportPairing({ twoPages, coverPage });
    return () => reportPairing(NO_PAIRING);
  }, [twoPages, coverPage, reportPairing]);

  // In scroll mode the layout must not depend on the current page, which changes while scrolling.
  const onlyPage = mode === "paged" ? rowOf(currentPage, { twoPages, coverPage })[0] : undefined;
  const rows = useMemo(() => {
    const all = buildRows(pageSizes.length, twoPages, coverPage);
    return onlyPage === undefined ? all : all.filter(([first]) => first === onlyPage);
  }, [onlyPage, pageSizes, twoPages, coverPage]);
  const layout = useMemo(
    () => buildLayout(rows, pageSizes, scale, rotation, viewport.width),
    [rows, pageSizes, scale, rotation, viewport.width]
  );

  const anchorRef = useRef<Anchor | undefined>(undefined);
  const placedRef = useRef<{ pdf: PDFDocumentProxy; mode: PagesMode; onlyPage?: number } | undefined>(undefined);
  const selectedRef = useRef<number[]>([]);
  // Where the library itself scrolled to. Being there says nothing about what the reader chose to look at.
  const ownScrollTopRef = useRef<number | undefined>(undefined);
  // The place the library last scrolled to, until the reader scrolls. Near the end of a document its top may
  // be out of reach until the zoom grows.
  const targetRef = useRef<{ pageNumber: number; at?: PagePoint } | undefined>(undefined);
  // The place in the document that a wheel zoom has to keep under the pointer, `x` and `y` from the area's corner.
  const pointerRef = useRef<{ anchor: Anchor; x: number; y: number } | undefined>(undefined);
  const smoothRef = useRef<{ timer?: ReturnType<typeof setTimeout> } | undefined>(undefined);

  const endSmooth = useCallback(() => {
    clearTimeout(smoothRef.current?.timer);
    smoothRef.current = undefined;
  }, []);

  const refresh = useCallback(() => {
    const area = areaRef.current;
    if (!area) return;
    anchorRef.current = anchorAt(layout, area.scrollLeft + area.clientWidth / 2, area.scrollTop);
    const near = pagesNear(layout, area.scrollTop, area.clientHeight);
    // Draw the end of an animated jump ahead, so that it does not arrive at a blank page.
    const ahead = smoothRef.current ? pagesNear(layout, ownScrollTopRef.current ?? 0, area.clientHeight) : [];
    // Removing a page that holds part of a selection would drop that part.
    const next = [...new Set([...near, ...ahead, ...selectedRef.current])];
    next.sort((a, b) => a - b);
    setMounted((previous) => (sameNumbers(previous, next) ? previous : next));
  }, [layout]);

  const scrollToPage = useCallback(
    (pageNumber: number, smooth: boolean, at?: PagePoint) => {
      const area = areaRef.current;
      const box = layout.boxes.find((candidate) => candidate.pageNumber === pageNumber);
      if (!area || !box) return;

      endSmooth();
      targetRef.current = { pageNumber, at };
      const furthest = Math.max(layout.height - area.clientHeight, 0);
      const top = Math.min(box.top + Math.round((at?.y ?? 0) * box.height) - PAGE_GAP, furthest);
      if (at && layout.width > area.clientWidth) {
        const left = box.left + at.x * box.width;
        if (left < area.scrollLeft || left > area.scrollLeft + area.clientWidth * 0.75) area.scrollLeft = left - PAGE_GAP;
      }
      const distance = Math.abs(top - area.scrollTop);

      const isNear = distance > 1 && distance <= area.clientHeight * SMOOTH_SCREENS;
      // jsdom has no `scrollTo`, and apps test their screens there.
      if (smooth && isNear && typeof area.scrollTo === "function" && !prefersReducedMotion()) {
        ownScrollTopRef.current = top;
        smoothRef.current = { timer: setTimeout(endSmooth, SCROLL_END_DELAY * 5) };
        refresh();
        area.scrollTo({ top, behavior: "smooth" });
        return;
      }
      area.scrollTop = top;
      ownScrollTopRef.current = area.scrollTop;
      refresh();
    },
    [layout, refresh, endSmooth]
  );

  const currentPageRef = useRef(currentPage);
  useBrowserLayoutEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  const reportVisible = useCallback(() => {
    const area = areaRef.current;
    if (!area || mode !== "scroll") return;
    const visible = mostVisiblePage(layout, area.scrollTop, area.clientHeight);
    // Both pages of a row are equally visible, so the one that somebody went to stays the current one.
    const [first, last] = rowOf(currentPageRef.current, { twoPages, coverPage });
    if (visible !== undefined && (visible < first || visible > last)) reportVisiblePage(visible);
  }, [layout, mode, twoPages, coverPage, reportVisiblePage]);

  useEffect(() => {
    const area = areaRef.current;
    if (!shortcuts || !area) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const corner = area.getBoundingClientRect();
      const x = event.clientX - corner.left;
      const y = event.clientY - corner.top;
      const anchor = anchorAt(layout, area.scrollLeft + x, area.scrollTop + y);
      if (zoomBy(wheelZoomFactor(event.deltaY)) && anchor) pointerRef.current = { anchor, x, y };
    };
    // React's own wheel events cannot stop the browser from zooming.
    area.addEventListener("wheel", onWheel, { passive: false });
    return () => area.removeEventListener("wheel", onWheel);
  }, [shortcuts, layout, zoomBy]);

  useBrowserLayoutEffect(() => {
    const area = areaRef.current;
    scrollAreaRef.current = area;
    return () => {
      if (scrollAreaRef.current === area) scrollAreaRef.current = null;
    };
  }, [scrollAreaRef]);

  useBrowserLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const measure = () =>
      setViewport((previous) =>
        previous.width === area.clientWidth && previous.height === area.clientHeight
          ? previous
          : { width: area.clientWidth, height: area.clientHeight }
      );
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  // This must not depend on `scale`, or two `Pages` of different sizes would keep correcting each other.
  useBrowserLayoutEffect(() => {
    if (!fit || !rows.length || !viewport.width || !viewport.height) return;
    reportFitScale(fitScale(fit, rows, pageSizes, rotation, viewport));
  }, [fit, rows, pageSizes, rotation, viewport, reportFitScale]);

  // Keep the reader's place whenever the layout changes; start at the current page when there is none yet.
  useBrowserLayoutEffect(() => {
    const area = areaRef.current;
    const pointer = pointerRef.current;
    pointerRef.current = undefined;
    if (!area) return;
    if (!pdf || !layout.boxes.length) {
      placedRef.current = undefined;
      selectedRef.current = [];
      setMounted([]);
      return;
    }

    const placed = placedRef.current;
    if (!placed || placed.pdf !== pdf || placed.mode !== mode || placed.onlyPage !== onlyPage) {
      placedRef.current = { pdf, mode, onlyPage };
      area.scrollLeft = (layout.width - area.clientWidth) / 2;
      scrollToPage(currentPage, false);
      return;
    }
    const underPointer = pointer && pointOf(layout, pointer.anchor);
    if (underPointer) {
      endSmooth();
      targetRef.current = undefined;
      area.scrollLeft = underPointer.x - pointer.x;
      area.scrollTop = underPointer.y - pointer.y;
      ownScrollTopRef.current = area.scrollTop;
      refresh();
      reportVisible();
      return;
    }
    const point = anchorRef.current && pointOf(layout, anchorRef.current);
    if (point) area.scrollLeft = point.x - area.clientWidth / 2;
    if (targetRef.current !== undefined) {
      scrollToPage(targetRef.current.pageNumber, false, targetRef.current.at);
      return;
    }
    if (point) {
      area.scrollTop = point.y;
      ownScrollTopRef.current = area.scrollTop;
    }
    refresh();
    // `currentPage` is only read when the place is new, and must not move the reader when it changes.
  }, [pdf, mode, onlyPage, layout, viewport.height]);

  const handledJumpRef = useRef(jump.id);
  useBrowserLayoutEffect(() => {
    if (handledJumpRef.current === jump.id) return;
    handledJumpRef.current = jump.id;
    scrollToPage(jump.pageNumber, mode === "scroll", jump.at);
  }, [jump, mode, scrollToPage]);

  // After the effects above, so that in paged mode the new page is already in place.
  const handledRevealRef = useRef(reveal?.id);
  useBrowserLayoutEffect(() => {
    if (!reveal || handledRevealRef.current === reveal.id) return;
    handledRevealRef.current = reveal.id;
    const area = areaRef.current;
    const point = pointOf(layout, { ...reveal, gap: 0 });
    if (!area || !point) return;

    endSmooth();
    targetRef.current = undefined;
    const { clientWidth, clientHeight } = area;
    const isInside = (at: number, size: number) => {
      const margin = Math.min(REVEAL_MARGIN, size / 4);
      return at >= margin && at <= size - margin;
    };
    if (!isInside(point.y - area.scrollTop, clientHeight)) area.scrollTop = Math.max(point.y - clientHeight / 2, 0);
    if (layout.width > clientWidth && !isInside(point.x - area.scrollLeft, clientWidth))
      area.scrollLeft = Math.max(point.x - clientWidth / 2, 0);
    // The current page is the one with the match, whichever page fills more of the screen.
    ownScrollTopRef.current = area.scrollTop;
    refresh();
  }, [reveal, layout, refresh, endSmooth]);

  useEffect(() => {
    const onSelectionChange = () => {
      const selection = document.getSelection();
      const range = selection && !selection.isCollapsed && selection.rangeCount ? selection.getRangeAt(0) : undefined;
      const pages = range ? [...(areaRef.current?.querySelectorAll<HTMLElement>("[data-page-number]") ?? [])] : [];
      selectedRef.current = pages
        .filter((page) => range?.intersectsNode(page))
        .map((page) => Number(page.dataset.pageNumber));
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, []);

  useEffect(() => endSmooth, [endSmooth]);

  const onScroll = () => {
    const area = areaRef.current;
    if (!area) return;
    refresh();

    const arrived = ownScrollTopRef.current !== undefined && Math.abs(area.scrollTop - ownScrollTopRef.current) <= 1;
    if (smoothRef.current && !arrived) {
      clearTimeout(smoothRef.current.timer);
      smoothRef.current.timer = setTimeout(endSmooth, SCROLL_END_DELAY);
      return;
    }
    endSmooth();
    if (arrived) return;

    ownScrollTopRef.current = undefined;
    targetRef.current = undefined;
    reportVisible();
  };

  const shown = new Set(mounted);

  return (
    <SlotHost container={container}>
      <div
        className={className ?? "rx-pdf-pages"}
        // Without the reserved gutter, fitting could make the scrollbar come and go forever.
        style={{ overflow: "auto", overflowAnchor: "none", scrollbarGutter: "stable", ...style }}
        ref={areaRef}
        tabIndex={0}
        onScroll={onScroll}
        onWheel={endSmooth}
        onPointerDown={endSmooth}
        onKeyDown={endSmooth}
      >
        {totalPages > 0 && (
          <div style={{ position: "relative", width: layout.width, height: layout.height }}>
            {layout.boxes
              .filter(({ pageNumber }) => shown.has(pageNumber))
              .map(({ pageNumber, left, top }) => (
                <PageSurface key={pageNumber} pageNumber={pageNumber} style={{ position: "absolute", left, top }} />
              ))}
          </div>
        )}
      </div>
    </SlotHost>
  );
};

export default Pages;
