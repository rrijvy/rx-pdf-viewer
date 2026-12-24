import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import { PAGE_GAP } from "../helpers/layout";
import useRxPdf from "../hooks/useRxPdf";
import type { PagesMode, RxPdfContextValue } from "../types";
import { mockState, resetPdfMock } from "./pdfMock";

const ROW = 800 + PAGE_GAP;

let viewer: RxPdfContextValue;
const Probe = () => {
  viewer = useRxPdf();
  return <span data-testid="total">{viewer.totalPages}</span>;
};

const view = (mode: PagesMode, props: Record<string, unknown> = {}, pagesProps = {}) => (
  <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf" {...props}>
    <Probe />
    <RxPdfViewer.Pages mode={mode} {...pagesProps} />
  </RxPdfViewer>
);

const start = async (mode: PagesMode, props: Record<string, unknown> = {}, pagesProps = {}) => {
  const result = render(view(mode, props, pagesProps));
  await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent(String(mockState.numPages)));
  const area = result.container.querySelector(".rx-pdf-pages") as HTMLElement;
  const pages = () => [...area.querySelectorAll<HTMLElement>("[data-page-number]")].map((page) => Number(page.dataset.pageNumber));
  const scrollTo = (top: number) => {
    fireEvent.wheel(area);
    area.scrollTop = top;
    fireEvent.scroll(area);
  };
  return { ...result, area, pages, scrollTo };
};

describe("Pages", () => {
  beforeEach(() => {
    resetPdfMock(50);
    // jsdom has no layout, so give the scroll area the size of a small window.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(700);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("two pages side by side", () => {
    it("shows and turns a pair at a time in paged mode", async () => {
      const { pages } = await start("paged", {}, { twoPages: true });
      expect(pages()).toEqual([1, 2]);
      act(() => viewer.nextPage());
      expect(pages()).toEqual([3, 4]);
      act(() => viewer.goToPage(6));
      expect(viewer.currentPage).toBe(6);
      act(() => viewer.previousPage());
      expect(pages()).toEqual([3, 4]);
      expect(viewer.currentPage).toBe(3);
    });

    it("keeps the cover alone when asked", async () => {
      const { pages } = await start("paged", {}, { twoPages: true, coverPage: true });
      expect(pages()).toEqual([1]);
      act(() => viewer.nextPage());
      expect(pages()).toEqual([2, 3]);
    });

    it("has no next or previous page inside the first and last pair", async () => {
      await start("paged", { initialPage: 49 }, { twoPages: true });
      expect(viewer.canGoNext).toBe(false);
      act(() => viewer.goToPage(2));
      expect(viewer.canGoPrevious).toBe(false);
      act(() => viewer.previousPage());
      expect(viewer.currentPage).toBe(2);
    });

    it("moves one row at a time in scroll mode", async () => {
      const { area } = await start("scroll", {}, { twoPages: true });
      act(() => viewer.nextPage());
      expect(viewer.currentPage).toBe(3);
      expect(area.scrollTop).toBe(ROW);
    });

    it("keeps the right-hand page as the current one after going to it", async () => {
      const { area, scrollTo } = await start("scroll", {}, { twoPages: true });
      act(() => viewer.goToPage(6));
      fireEvent.scroll(area);
      fireEvent(area, new Event("scrollend"));
      expect(viewer.currentPage).toBe(6);
      scrollTo(ROW * 2 + 5);
      expect(viewer.currentPage).toBe(6);
      scrollTo(ROW * 3);
      expect(viewer.currentPage).toBe(7);
    });

    it("keeps the page when switched on and off, and turns single pages again", async () => {
      const { rerender, pages } = await start("paged", { initialPage: 8 }, { twoPages: true });
      expect(pages()).toEqual([7, 8]);
      rerender(view("paged", { initialPage: 8 }));
      expect(pages()).toEqual([8]);
      act(() => viewer.nextPage());
      expect(pages()).toEqual([9]);
    });
  });

  describe("scroll mode", () => {
    it("draws only the pages near the screen", async () => {
      const { pages, scrollTo } = await start("scroll");
      expect(pages()).toEqual([1, 2]);

      scrollTo(ROW * 20);
      expect(pages()).toEqual([20, 21, 22]);
      await waitFor(() => expect(mockState.renderCalls.map((call) => call.pageNumber)).toContain(21));
      expect(mockState.renderCalls.length).toBeLessThan(10);
    });

    it("keeps room for the pages it does not draw", async () => {
      const { area } = await start("scroll");
      expect((area.firstElementChild as HTMLElement).style.height).toBe(`${ROW * 50 + PAGE_GAP}px`);
    });

    it("follows the reader without moving them", async () => {
      const { area, scrollTo } = await start("scroll");
      scrollTo(ROW * 7 + 30);

      expect(viewer.currentPage).toBe(8);
      expect(area.scrollTop).toBe(ROW * 7 + 30);
    });

    it("scrolls to a page when asked", async () => {
      const { area } = await start("scroll");
      act(() => viewer.goToPage(30));

      expect(area.scrollTop).toBe(ROW * 29);
      expect(viewer.currentPage).toBe(30);
    });

    it("goes back to the top of the current page when it is asked for again", async () => {
      const { area, scrollTo } = await start("scroll");
      scrollTo(ROW * 7 + 30);
      act(() => viewer.goToPage(8));

      expect(area.scrollTop).toBe(ROW * 7);
    });

    it("keeps the requested page number at the end, where it cannot reach the top", async () => {
      resetPdfMock(3);
      const { area } = await start("scroll", { initialScale: 0.5 });
      act(() => viewer.goToPage(3));
      fireEvent.scroll(area);

      expect(viewer.currentPage).toBe(3);
    });

    it("animates a short jump, and does not report the pages it passes", async () => {
      const { area, pages } = await start("scroll");
      const scrollTo = vi.fn();
      area.scrollTo = scrollTo as unknown as typeof area.scrollTo;

      act(() => viewer.goToPage(3));
      expect(scrollTo).toHaveBeenCalledWith({ top: ROW * 2, behavior: "smooth" });
      expect(pages()).toEqual([1, 2, 3, 4]);

      area.scrollTop = ROW;
      fireEvent.scroll(area);
      expect(viewer.currentPage).toBe(3);
    });

    it("does not animate for readers who prefer less motion", async () => {
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduced-motion") }));
      const { area } = await start("scroll");
      act(() => viewer.goToPage(3));

      expect(area.scrollTop).toBe(ROW * 2);
      vi.unstubAllGlobals();
    });

    it("keeps the reader's place when zooming", async () => {
      const { area, scrollTo } = await start("scroll");
      scrollTo(ROW * 9 + PAGE_GAP + 400);
      act(() => viewer.setScale(2));

      expect(area.scrollTop).toBe((1600 + PAGE_GAP) * 9 + PAGE_GAP + 800);
      expect(viewer.currentPage).toBe(10);
    });

    it("keeps the reader's place when the real page sizes arrive", async () => {
      mockState.numPages = 200;
      for (let page = 2; page <= 200; page++) mockState.sizes[page] = { width: 800, height: 600 };
      const { area } = await start("scroll", { initialPage: 150 });

      await waitFor(() => expect(area.scrollTop).toBe(800 + PAGE_GAP + (600 + PAGE_GAP) * 148));
      expect(viewer.currentPage).toBe(150);
    });

    it("does not remove a page that holds part of a selection", async () => {
      const { area, pages, scrollTo } = await start("scroll");
      const text = area.querySelector('[data-page-number="1"] .rx-pdf-text-layer') as HTMLElement;
      text.append("some text");
      document.getSelection()!.selectAllChildren(text);
      fireEvent(document, new Event("selectionchange"));

      scrollTo(ROW * 20);
      expect(pages()).toEqual([1, 20, 21, 22]);

      document.getSelection()!.removeAllRanges();
      fireEvent(document, new Event("selectionchange"));
      scrollTo(ROW * 21);
      expect(pages()).toEqual([21, 22, 23]);
    });
  });

  describe("paged mode", () => {
    it("shows one page at a time", async () => {
      const { pages } = await start("paged");
      expect(pages()).toEqual([1]);

      act(() => viewer.nextPage());
      expect(pages()).toEqual([2]);
    });

    it("starts each page at its top, and scrolling does not change the page", async () => {
      const { area, scrollTo } = await start("paged");
      scrollTo(100);
      expect(viewer.currentPage).toBe(1);

      act(() => viewer.nextPage());
      expect(area.scrollTop).toBe(0);
    });
  });

  describe("fit", () => {
    const resize = (width: number, height: number) => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(height);
      act(() => observers.forEach((notify) => notify()));
    };
    let observers: (() => void)[];

    beforeEach(() => {
      observers = [];
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(notify: () => void) {
            observers.push(notify);
          }
          observe() {}
          disconnect() {}
        }
      );
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("fits the width, and keeps fitting when the size changes", async () => {
      await start("scroll");
      act(() => viewer.setFit("width"));
      expect(viewer.scale).toBeCloseTo(976 / 600);

      resize(624, 700);
      expect(viewer.scale).toBe(1);
      expect(viewer.fit).toBe("width");
    });

    it("shows the whole current page", async () => {
      const { area, scrollTo } = await start("scroll");
      scrollTo(ROW * 7 + 300);
      act(() => viewer.setFit("page"));

      expect(viewer.scale).toBeCloseTo(676 / 800);
      expect(viewer.currentPage).toBe(8);
      expect(area.scrollTop).toBe((676 + PAGE_GAP) * 7);
    });

    it("reaches the top of the last page once it grows", async () => {
      resetPdfMock(3);
      const { area } = await start("scroll", { initialScale: 0.25 });
      // jsdom does not limit scrolling to the content, as a browser does, but the viewer's own limit applies.
      act(() => viewer.goToPage(3));
      act(() => viewer.setFit("page"));

      expect(area.scrollTop).toBe((676 + PAGE_GAP) * 2);
      expect(viewer.currentPage).toBe(3);
    });

    it("starts fitted when asked", async () => {
      await start("scroll", { initialScale: "width" });
      expect(viewer.scale).toBeCloseTo(976 / 600);
    });

    it("fits each page by itself in paged mode", async () => {
      resetPdfMock(3);
      mockState.sizes[2] = { width: 1200, height: 600 };
      await start("paged", { initialScale: "width" });
      act(() => viewer.nextPage());

      await waitFor(() => expect(viewer.scale).toBeCloseTo(976 / 1200));
    });

    it("stops fitting once the reader zooms, starting from the fitted size", async () => {
      await start("scroll", { initialScale: "width" });
      act(() => viewer.zoomIn());
      expect(viewer.scale).toBe(1.75);
      expect(viewer.fit).toBeUndefined();

      resize(624, 700);
      expect(viewer.scale).toBe(1.75);
    });

    it("switches between page and width with one button", async () => {
      render(
        <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf">
          <Probe />
          <RxPdfViewer.FitButton />
          <RxPdfViewer.Pages />
        </RxPdfViewer>
      );
      await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("50"));

      fireEvent.click(screen.getByTitle("Fit to page"));
      expect(viewer.fit).toBe("page");
      fireEvent.click(screen.getByTitle("Fit to width"));
      expect(viewer.fit).toBe("width");
      expect(screen.getByTitle("Fit to page")).toBeInTheDocument();
    });
  });

  it("does not scroll back when the page box loses focus", async () => {
    const { container } = render(
      <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf">
        <Probe />
        <RxPdfViewer.PageInput />
        <RxPdfViewer.Pages />
      </RxPdfViewer>
    );
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("50"));
    const area = container.querySelector(".rx-pdf-pages") as HTMLElement;
    const box = screen.getByTitle("Page number");

    fireEvent.change(box, { target: { value: "4" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(area.scrollTop).toBe(ROW * 3);

    area.scrollTop = ROW * 3 + 200;
    fireEvent.scroll(area);
    fireEvent.blur(box);
    expect(area.scrollTop).toBe(ROW * 3 + 200);
  });

  it("keeps the page when the mode changes", async () => {
    const { area, pages, rerender, scrollTo } = await start("scroll");
    scrollTo(ROW * 12);
    expect(viewer.currentPage).toBe(13);

    rerender(view("paged"));
    expect(pages()).toEqual([13]);

    act(() => viewer.nextPage());
    rerender(view("scroll"));
    expect(viewer.currentPage).toBe(14);
    expect(area.scrollTop).toBe(ROW * 13);
  });
});
