import type { FitMode } from "../types";
import { clampScale } from "./limits";

export type PageSize = { width: number; height: number };

export type PageBox = PageSize & { pageNumber: number; left: number; top: number };

export type Layout = PageSize & { boxes: PageBox[] };

export type Pairing = { twoPages: boolean; coverPage: boolean };

export const NO_PAIRING: Pairing = { twoPages: false, coverPage: false };

/** The first and last page of the row that a page is in. The last may lie beyond the end of the document. */
export const rowOf = (pageNumber: number, { twoPages, coverPage }: Pairing): [number, number] => {
  if (!twoPages || (coverPage && pageNumber <= 1)) return [pageNumber, pageNumber];
  const isFirst = (pageNumber % 2 === 0) === coverPage;
  return isFirst ? [pageNumber, pageNumber + 1] : [pageNumber - 1, pageNumber];
};

export const buildRows = (totalPages: number, twoPages = false, coverPage = false): number[][] => {
  const rows: number[][] = [];
  for (let first = 1; first <= totalPages; ) {
    const last = Math.min(rowOf(first, { twoPages, coverPage })[1], totalPages);
    rows.push(last > first ? [first, last] : [first]);
    first = last + 1;
  }
  return rows;
};

/**
 * A point in the document that stays meaningful when the zoom or the page sizes change. `x` and `y` are
 * fractions of the page. `gap` is the distance above or below the page, which does not grow with the zoom.
 */
export type Anchor = { pageNumber: number; x: number; y: number; gap: number };

export const PAGE_GAP = 12;

/** `size` is the page at 100%, before the reader's own rotation. */
export const displaySize = ({ width, height }: PageSize, scale: number, rotation: number): PageSize => {
  const sideways = rotation % 180 !== 0;
  return {
    width: Math.floor((sideways ? height : width) * scale),
    height: Math.floor((sideways ? width : height) * scale),
  };
};

type Row = PageSize & { sizes: PageSize[]; gaps: number };

const measureRows = (rows: number[][], sizes: PageSize[], scale: number, rotation: number): Row[] =>
  rows.map((row) => {
    const shown = row.map((pageNumber) => displaySize(sizes[pageNumber - 1], scale, rotation));
    return {
      sizes: shown,
      width: shown.reduce((sum, size) => sum + size.width, 0),
      height: shown.reduce((max, size) => Math.max(max, size.height), 0),
      gaps: (row.length - 1) * PAGE_GAP,
    };
  });

export const buildLayout = (
  rows: number[][],
  sizes: PageSize[],
  scale: number,
  rotation: number,
  viewportWidth: number
): Layout => {
  const measured = measureRows(rows, sizes, scale, rotation);
  const widest = measured.reduce((max, row) => Math.max(max, row.width + row.gaps), 0);
  const width = Math.max(viewportWidth, widest + PAGE_GAP * 2);

  let top = PAGE_GAP;
  const boxes = measured.flatMap((row, index) => {
    let left = Math.round((width - row.width - row.gaps) / 2);
    const inRow = row.sizes.map((size, column) => {
      const box = { ...size, pageNumber: rows[index][column], left, top };
      left += size.width + PAGE_GAP;
      return box;
    });
    top += row.height + PAGE_GAP;
    return inRow;
  });

  return { width, height: boxes.length ? top : 0, boxes };
};

/** The zoom at which the widest row fits across the screen, or at which every row fits whole. */
export const fitScale = (
  fit: FitMode,
  rows: number[][],
  sizes: PageSize[],
  rotation: number,
  viewport: PageSize
) => {
  const measured = measureRows(rows, sizes, 1, rotation);
  const across = Math.min(...measured.map((row) => (viewport.width - PAGE_GAP * 2 - row.gaps) / Math.max(row.width, 1)));
  const down = (viewport.height - PAGE_GAP * 2) / measured.reduce((max, row) => Math.max(max, row.height), 1);
  return clampScale(fit === "width" ? across : Math.min(across, down));
};

/** Pages on screen, plus one more row on each side so that slow scrolling never meets a blank page. */
export const pagesNear = ({ boxes }: Layout, scrollTop: number, viewportHeight: number): number[] => {
  const bottom = scrollTop + viewportHeight;
  let first = boxes.findIndex((box) => box.top + box.height > scrollTop);
  if (first === -1) first = boxes.length - 1;
  let last = first;
  while (last + 1 < boxes.length && boxes[last + 1].top < bottom) last++;
  if (first === -1) return [];
  const above = boxes[Math.max(first - 1, 0)].top;
  const below = boxes[Math.min(last + 1, boxes.length - 1)].top;
  return boxes.filter(({ top }) => top >= above && top <= below).map((box) => box.pageNumber);
};

export const mostVisiblePage = ({ boxes }: Layout, scrollTop: number, viewportHeight: number) => {
  let best: number | undefined;
  let bestHeight = 0;
  for (const { pageNumber, top, height } of boxes) {
    const visible = Math.min(top + height, scrollTop + viewportHeight) - Math.max(top, scrollTop);
    if (visible > bestHeight) {
      best = pageNumber;
      bestHeight = visible;
    }
  }
  return best;
};

export const anchorAt = ({ boxes }: Layout, x: number, y: number): Anchor | undefined => {
  let box = boxes[0];
  for (const candidate of boxes) {
    if (candidate.top > y) break;
    const isBeside = candidate.top === box.top && candidate !== box;
    if (!isBeside || x >= candidate.left) box = candidate;
  }
  if (!box) return undefined;
  const inside = Math.min(Math.max(y - box.top, 0), box.height);
  return {
    pageNumber: box.pageNumber,
    x: (x - box.left) / box.width,
    y: inside / box.height,
    gap: y - box.top - inside,
  };
};

export const pointOf = ({ boxes }: Layout, anchor: Anchor) => {
  const box = boxes.find(({ pageNumber }) => pageNumber === anchor.pageNumber);
  return box && { x: box.left + anchor.x * box.width, y: box.top + anchor.y * box.height + anchor.gap };
};
