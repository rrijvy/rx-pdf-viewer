import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

const view = (mode: PagesMode, props = {}, bar = true) => (
  <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf" {...props}>
    <RxPdfViewer.Frame shortcuts>
      <Probe />
      <RxPdfViewer.SearchButton />
      {bar && <RxPdfViewer.SearchBar />}
      <input aria-label="notes" />
      <RxPdfViewer.Pages mode={mode} />
    </RxPdfViewer.Frame>
  </RxPdfViewer>
);

const start = async (mode: PagesMode = "scroll", props = {}, bar = true) => {
  const result = render(view(mode, props, bar));
  await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent(String(mockState.numPages)));
  return { ...result, area: result.container.querySelector(".rx-pdf-pages") as HTMLElement };
};

const box = () => screen.getByPlaceholderText("Find in document") as HTMLInputElement;
const count = () => screen.getByRole("status").textContent;
const find = async (query: string, expected: string) => {
  if (!viewer.search.isOpen) act(() => viewer.openSearch());
  fireEvent.change(box(), { target: { value: query } });
  await waitFor(() => {
    expect(viewer.search.isSearching).toBe(false);
    expect(count()).toBe(expected);
  });
};

describe("search", () => {
  beforeEach(() => {
    resetPdfMock(20);
    mockState.texts = { 2: ["a cat here", "and a Cat there"], 9: ["concat"], 15: ["one cat"] };
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(700);
    // jsdom has no layout. Every piece of text becomes a box, and the page is 600 by 800 at the corner.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 600, 800));
    Range.prototype.getClientRects = function () {
      return [new DOMRect(60, 80, 30, 16)] as unknown as DOMRectList;
    };
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(Range.prototype, "getClientRects");
  });

  it("finds text on pages that are not drawn, and goes there", async () => {
    const { area } = await start();
    await find("one cat", "1/1");

    expect(viewer.currentPage).toBe(15);
    expect(area.scrollTop).toBeGreaterThan(ROW * 13);
    await waitFor(() => expect(area.querySelector('[data-page-number="15"] .rx-pdf-match-current')).not.toBeNull());
  });

  it("starts from the page being read, and counts in reading order", async () => {
    await start("scroll", { initialPage: 9 });
    await find("cat", "3/4");
    expect(viewer.currentPage).toBe(9);

    act(() => viewer.nextMatch());
    expect(count()).toBe("4/4");
    expect(viewer.currentPage).toBe(15);
    act(() => viewer.nextMatch());
    expect(count()).toBe("1/4");
    expect(viewer.currentPage).toBe(2);
    act(() => viewer.previousMatch());
    expect(count()).toBe("4/4");
  });

  it("counts every step of quick input", async () => {
    await start();
    await find("cat", "1/4");
    act(() => {
      viewer.nextMatch();
      viewer.nextMatch();
    });
    expect(count()).toBe("3/4");
  });

  it("stays on the match while more letters are typed", async () => {
    await start();
    await find("ca", "1/4");
    act(() => viewer.nextMatch());
    await find("cat", "2/4");
  });

  it("wraps to an earlier page when nothing follows", async () => {
    await start("scroll", { initialPage: 18 });
    await find("concat", "1/1");
    expect(viewer.currentPage).toBe(9);
  });

  it("changes the page in paged mode", async () => {
    const { area } = await start("paged");
    await find("one cat", "1/1");
    expect(viewer.currentPage).toBe(15);
    expect(area.querySelectorAll("[data-page-number]")).toHaveLength(1);
  });

  it("does not move the reader when the match is already on screen", async () => {
    mockState.texts = { 1: ["cat"] };
    const { area } = await start();
    await find("cat", "1/1");
    expect(area.scrollTop).toBe(0);
  });

  it("says when there is nothing to find", async () => {
    await start();
    await find("zebra", "0/0");
    expect(viewer.currentPage).toBe(1);
    expect(screen.getByTitle("Next match")).toBeDisabled();
    await find("", "");
  });

  it("matches case and whole words", async () => {
    await start();
    await find("cat", "1/4");
    await userEvent.click(screen.getByTitle("Match case"));
    await waitFor(() => expect(count()).toBe("1/3"));
    await userEvent.click(screen.getByTitle("Whole words"));
    await waitFor(() => expect(count()).toBe("1/2"));
    expect(screen.getByTitle("Whole words")).toHaveAttribute("aria-pressed", "true");
  });

  it("highlights every match on a page, or only the current one", async () => {
    const { area } = await start("scroll", { initialPage: 2 });
    await find("cat", "1/4");
    await waitFor(() => expect(area.querySelectorAll(".rx-pdf-match")).toHaveLength(2));
    const mark = area.querySelector(".rx-pdf-match") as HTMLElement;
    expect(mark.style.left).toBe("10%");
    expect(mark.style.width).toBe("5%");

    await userEvent.click(screen.getByTitle("Highlight all"));
    expect(area.querySelectorAll(".rx-pdf-match")).toHaveLength(1);
    expect(area.querySelectorAll(".rx-pdf-match-current")).toHaveLength(1);
  });

  it("closes, forgets the highlights, and remembers the words", async () => {
    const { area } = await start("scroll", { initialPage: 2 });
    await find("cat", "1/4");
    await waitFor(() => expect(area.querySelectorAll(".rx-pdf-match")).toHaveLength(2));

    fireEvent.keyDown(box(), { key: "Escape" });
    expect(screen.queryByPlaceholderText("Find in document")).toBeNull();
    expect(area.querySelectorAll(".rx-pdf-match")).toHaveLength(0);

    await userEvent.click(screen.getByTitle("Find"));
    expect(box()).toHaveValue("cat");
    await waitFor(() => expect(count()).toBe("1/4"));
  });

  it("closes when another document opens", async () => {
    const { rerender } = await start();
    await find("cat", "1/4");
    rerender(view("scroll", { documentSrc: "/b.pdf" }));
    await waitFor(() => expect(viewer.isLoading).toBe(false));
    expect(viewer.search.isOpen).toBe(false);
    expect(viewer.search.totalMatches).toBe(0);
  });

  it("survives a page whose text cannot be read", async () => {
    mockState.textFails = [9];
    await start();
    await find("cat", "1/3");
  });

  it("reads each page only once", async () => {
    await start();
    await find("ca", "1/4");
    const reads = mockState.textReads;
    await find("cat", "1/4");
    // Drawing a page reads its text as well, for the text layer.
    expect(mockState.textReads - reads).toBeLessThan(5);
  });

  describe("keys", () => {
    it("opens with Ctrl + F, even from a field, and selects the words when already open", async () => {
      const { area } = await start();
      act(() => area.focus());
      expect(fireEvent.keyDown(area, { key: "f", ctrlKey: true })).toBe(false);
      expect(box()).toHaveFocus();
      await find("cat", "1/4");

      const notes = screen.getByLabelText("notes");
      act(() => notes.focus());
      expect(fireEvent.keyDown(notes, { key: "f", ctrlKey: true })).toBe(false);
      expect(box()).toHaveFocus();
      expect([box().selectionStart, box().selectionEnd]).toEqual([0, 3]);
    });

    it("leaves Ctrl + F to the browser when there is no find bar", async () => {
      const { area } = await start("scroll", {}, false);
      act(() => area.focus());
      expect(fireEvent.keyDown(area, { key: "f", ctrlKey: true })).toBe(true);
      expect(viewer.search.isOpen).toBe(false);
    });

    it("moves with Enter and Shift + Enter, but not while composing", async () => {
      await start();
      await find("cat", "1/4");
      fireEvent.keyDown(box(), { key: "Enter" });
      expect(count()).toBe("2/4");
      fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
      expect(count()).toBe("2/4");
      fireEvent.keyDown(box(), { key: "Enter", shiftKey: true });
      expect(count()).toBe("1/4");
    });

    it("gives the focus to the pages when it closes, unless it is elsewhere", async () => {
      const { area } = await start();
      act(() => viewer.openSearch());
      expect(box()).toHaveFocus();
      fireEvent.keyDown(box(), { key: "Escape" });
      expect(area).toHaveFocus();

      act(() => viewer.openSearch());
      const notes = screen.getByLabelText("notes");
      act(() => notes.focus());
      act(() => viewer.closeSearch());
      expect(notes).toHaveFocus();
    });

    it("closes with Escape from anywhere in the viewer", async () => {
      const { area } = await start();
      act(() => viewer.openSearch());
      act(() => area.focus());
      fireEvent.keyDown(area, { key: "Escape" });
      expect(viewer.search.isOpen).toBe(false);
      expect(fireEvent.keyDown(area, { key: "Escape" })).toBe(true);
    });
  });

  it("works with a box of your own", async () => {
    render(
      <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf">
        <Probe />
        <RxPdfViewer.SearchInput />
        <RxPdfViewer.MatchCount />
      </RxPdfViewer>
    );
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("20"));
    expect(box()).not.toHaveFocus();
    fireEvent.change(box(), { target: { value: "cat" } });
    await waitFor(() => expect(count()).toBe("1/4"));
  });
});
