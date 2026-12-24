import { describe, expect, it } from "vitest";
import { PAGE_GAP, anchorAt, buildLayout, buildRows, displaySize, fitScale, mostVisiblePage, pagesNear, pointOf } from "../helpers/layout";
import { canvasPixelRatio } from "../helpers/limits";

const portrait = { width: 600, height: 800 };
const landscape = { width: 800, height: 600 };
const rows = (count: number) => buildRows(count);
const tall = (count: number, scale = 1) => buildLayout(rows(count), new Array(count).fill(portrait), scale, 0, 1000);

describe("page layout", () => {
  it("swaps width and height for a sideways page", () => {
    expect(displaySize(portrait, 2, 90)).toEqual({ width: 1600, height: 1200 });
    expect(displaySize(portrait, 2, 180)).toEqual({ width: 1200, height: 1600 });
  });

  it("stacks and centres pages of different sizes", () => {
    const { boxes, width, height } = buildLayout([[1], [2]], [portrait, landscape], 1, 0, 1000);

    expect(width).toBe(1000);
    expect(boxes[0]).toMatchObject({ left: 200, top: PAGE_GAP });
    expect(boxes[1]).toMatchObject({ left: 100, top: PAGE_GAP * 2 + 800 });
    expect(height).toBe(PAGE_GAP * 3 + 1400);
  });

  it("grows wider than the screen for a page that does not fit", () => {
    expect(buildLayout([[1]], [portrait], 3, 0, 1000).width).toBe(1800 + PAGE_GAP * 2);
  });

  it("picks the pages on screen and one on each side", () => {
    expect(pagesNear(tall(100), 0, 700)).toEqual([1, 2]);
    expect(pagesNear(tall(100), 812 * 49 + PAGE_GAP, 700)).toEqual([49, 50, 51]);
    expect(pagesNear(tall(3), 1e6, 700)).toEqual([2, 3]);
    expect(pagesNear(tall(0), 0, 700)).toEqual([]);
  });

  it("finds the page that fills most of the screen", () => {
    expect(mostVisiblePage(tall(3), 300, 700)).toBe(1);
    expect(mostVisiblePage(tall(3), 600, 700)).toBe(2);
    expect(mostVisiblePage(tall(0), 0, 700)).toBeUndefined();
  });

  it("finds the same spot again after zooming", () => {
    const anchor = anchorAt(tall(5), 500, 1200)!;
    const point = pointOf(tall(5, 2), anchor)!;

    expect(anchor.pageNumber).toBe(2);
    expect(anchorAt(tall(5, 2), point.x, point.y)!.y).toBeCloseTo(anchor.y);
  });

  it("does not stretch the space between pages", () => {
    const aboveThirdPage = tall(5).boxes[2].top - PAGE_GAP;
    const point = pointOf(tall(5, 2), anchorAt(tall(5), 500, aboveThirdPage)!)!;
    expect(point.y).toBe(tall(5, 2).boxes[2].top - PAGE_GAP);

    expect(pointOf(tall(5, 2), anchorAt(tall(5), 500, 0)!)!.y).toBe(0);
  });
});

describe("fitScale", () => {
  const screen = { width: 1000, height: 700 };

  it("fits the widest page across the screen", () => {
    const scale = fitScale("width", [[1], [2]], [portrait, landscape], 0, screen);
    expect(scale).toBeCloseTo((1000 - PAGE_GAP * 2) / 800);
    expect(buildLayout([[1], [2]], [portrait, landscape], scale, 0, 1000).width).toBe(1000);
  });

  it("fits a whole page on the screen", () => {
    expect(fitScale("page", [[1]], [portrait], 0, screen)).toBeCloseTo((700 - PAGE_GAP * 2) / 800);
  });

  it("uses the turned page", () => {
    expect(fitScale("page", [[1]], [portrait], 90, screen)).toBeCloseTo((700 - PAGE_GAP * 2) / 600);
  });

  it("stays within the zoom limits", () => {
    expect(fitScale("width", [[1]], [{ width: 10, height: 10 }], 0, screen)).toBe(5);
    expect(fitScale("page", [[1]], [{ width: 9e4, height: 9e4 }], 0, screen)).toBe(0.25);
  });
});

describe("two pages side by side", () => {
  const pairs = (count: number, scale = 1) =>
    buildLayout(buildRows(count, true), new Array(count).fill(portrait), scale, 0, 1500);

  it("pairs the pages, with or without a cover", () => {
    expect(buildRows(5)).toEqual([[1], [2], [3], [4], [5]]);
    expect(buildRows(5, true)).toEqual([[1, 2], [3, 4], [5]]);
    expect(buildRows(5, true, true)).toEqual([[1], [2, 3], [4, 5]]);
    expect(buildRows(0, true, true)).toEqual([]);
  });

  it("centres each pair, and a page left alone", () => {
    const { boxes, height } = pairs(3);
    expect(boxes.map(({ left, top }) => [left, top])).toEqual([
      [144, PAGE_GAP],
      [756, PAGE_GAP],
      [450, PAGE_GAP * 2 + 800],
    ]);
    expect(height).toBe(PAGE_GAP * 3 + 1600);
  });

  it("starts the next row below the taller page", () => {
    const { boxes } = buildLayout(buildRows(3, true), [landscape, portrait, portrait], 1, 0, 1500);
    expect(boxes[2].top).toBe(PAGE_GAP * 2 + 800);
  });

  it("draws one more row on each side", () => {
    expect(pagesNear(pairs(20), 812 * 4 + PAGE_GAP, 700)).toEqual([7, 8, 9, 10, 11, 12]);
  });

  it("names the left page when both are equally visible", () => {
    expect(mostVisiblePage(pairs(6), 812, 700)).toBe(3);
  });

  it("finds the same spot again on either page", () => {
    for (const x of [300, 1000]) {
      const anchor = anchorAt(pairs(6), x, 1200)!;
      expect(anchor.pageNumber).toBe(x === 300 ? 3 : 4);
      expect(pointOf(pairs(6), anchor)).toEqual({ x, y: 1200 });
    }
  });

  it("fits the pair", () => {
    const sizes = [portrait, portrait];
    const across = fitScale("width", [[1, 2]], sizes, 0, { width: 1000, height: 700 });
    expect(across).toBeCloseTo((1000 - PAGE_GAP * 3) / 1200);
    expect(buildLayout([[1, 2]], sizes, across, 0, 1000).width).toBe(1000);
    expect(fitScale("page", [[1, 2]], sizes, 0, { width: 2000, height: 700 })).toBeCloseTo((700 - PAGE_GAP * 2) / 800);
  });
});

describe("canvasPixelRatio", () => {
  it("follows the screen", () => {
    expect(canvasPixelRatio(600, 800, 2)).toBe(2);
  });

  it("drops for a page that would make a canvas too large", () => {
    const ratio = canvasPixelRatio(3300, 4400, 2);
    expect(3300 * ratio * 4400 * ratio).toBeLessThanOrEqual(2 ** 24 + 1);
  });
});
