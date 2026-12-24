import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import useRxPdf from "../hooks/useRxPdf";
import type { RxPdfContextValue } from "../types";
import { mockState, resetPdfMock } from "./pdfMock";

import { PAGE_GAP } from "../helpers/layout";

const ROW = 800 + PAGE_GAP;

let viewer: RxPdfContextValue;
const Probe = () => {
  viewer = useRxPdf();
  return null;
};

const start = async (slots: React.ReactNode = <RxPdfViewer.Pages />, props = {}) => {
  const result = render(
    <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf" {...props}>
      <Probe />
      {slots}
    </RxPdfViewer>
  );
  await waitFor(() => expect(viewer.pdf).toBeDefined());
  return { ...result, area: result.container.querySelector(".rx-pdf-pages") as HTMLElement };
};

const ref = (page: number) => ({ num: page, gen: 0 });

beforeEach(() => {
  resetPdfMock(20);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(700);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("goToDestination", () => {
  const go = (destination: string | unknown[]) => act(() => viewer.goToDestination(destination));

  it("goes to the place on the page, not only to the page", async () => {
    const { area } = await start();
    // Counted from the bottom of an 800 high page, so 200 from its top.
    await go([ref(9), { name: "XYZ" }, 0, 600, 0]);
    expect(viewer.currentPage).toBe(9);
    expect(area.scrollTop).toBe(ROW * 8 + 200);
    await go([ref(5), { name: "FitH" }, 700]);
    expect(area.scrollTop).toBe(ROW * 4 + 100);
    await go([ref(6), { name: "FitR" }, 10, 100, 200, 500]);
    expect(area.scrollTop).toBe(ROW * 5 + 300);
  });

  it("goes to the top when the place is not given", async () => {
    const { area } = await start();
    await go([ref(4), { name: "Fit" }]);
    expect(area.scrollTop).toBe(ROW * 3);
    await go([ref(3), { name: "XYZ" }, null, null, null]);
    expect(area.scrollTop).toBe(ROW * 2);
  });

  it("knows names, and page numbers counted from 0", async () => {
    mockState.destinations = { chapter: [ref(7), { name: "Fit" }] };
    await start();
    await go("chapter");
    expect(viewer.currentPage).toBe(7);
    await go([1, { name: "Fit" }]);
    expect(viewer.currentPage).toBe(2);
  });

  it("ignores a destination that does not exist", async () => {
    await start();
    await go("nowhere");
    await go([ref(99), { name: "Fit" }]);
    await go([99, { name: "Fit" }]);
    await go([]);
    expect(viewer.currentPage).toBe(1);
  });

  it("keeps the place when the zoom changes", async () => {
    const { area } = await start();
    await go([ref(9), { name: "XYZ" }, 0, 600, 0]);
    act(() => viewer.setScale(2));
    expect(area.scrollTop).toBe((1600 + PAGE_GAP) * 8 + 400);
  });

  it("works in paged mode", async () => {
    const { area } = await start(<RxPdfViewer.Pages mode="paged" />);
    await go([ref(9), { name: "XYZ" }, 0, 750, 0]);
    expect(viewer.currentPage).toBe(9);
    expect(area.scrollTop).toBe(50);
  });
});

describe("links", () => {
  const link = (extra: object) => ({ subtype: "Link", rect: [60, 700, 120, 720], ...extra });

  it("opens web links in a new tab, safely", async () => {
    mockState.annotations = { 1: [link({ id: "1", url: "https://example.com/", overlaidText: "Example" })] };
    await start();
    const anchor = await screen.findByRole("link", { name: "Example" });
    expect(anchor).toHaveAttribute("href", "https://example.com/");
    expect(anchor).toHaveAttribute("target", "_blank");
    expect(anchor.getAttribute("rel")).toContain("noopener");
    expect(anchor.style.left).toBe("10%");
    expect(anchor.style.top).toBe("10%");
    expect(anchor.style.width).toBe("10%");
    expect(anchor.style.height).toBe("2.5%");
  });

  it("follows links inside the document", async () => {
    mockState.annotations = { 1: [link({ id: "1", dest: [ref(8), { name: "Fit" }], overlaidText: "Chapter 8" })] };
    await start();
    await userEvent.click(await screen.findByRole("link", { name: "Chapter 8" }));
    await waitFor(() => expect(viewer.currentPage).toBe(8));
  });

  it("follows page commands", async () => {
    mockState.annotations = { 1: [link({ id: "1", action: "LastPage", overlaidText: "End" })] };
    await start();
    await userEvent.click(await screen.findByRole("link", { name: "End" }));
    expect(viewer.currentPage).toBe(20);
  });

  it("leaves out what is not a link, or leads nowhere it can go", async () => {
    mockState.annotations = {
      1: [
        link({ id: "1", unsafeUrl: "javascript:alert(1)" }),
        link({ id: "2", action: "GoBack" }),
        { subtype: "Highlight", id: "3", rect: [0, 0, 1, 1], url: "https://example.com/" },
        link({ id: "4", url: "https://example.com/" }),
      ],
    };
    await start();
    const all = await screen.findAllByRole("link");
    expect(all).toHaveLength(1);
    expect(all[0]).toHaveAccessibleName("https://example.com/");
  });
});

describe("outline", () => {
  const item = (title: string, extra = {}) => ({ title, dest: null, url: null, items: [], ...extra });

  it("shows the chapters and goes to them", async () => {
    mockState.outline = [
      item("One", { dest: [ref(2), { name: "Fit" }], items: [item("One and a half", { dest: [ref(3), { name: "Fit" }] })] }),
      item("Two", { dest: "two" }),
    ];
    mockState.destinations = { two: [ref(10), { name: "Fit" }] };
    await start(<RxPdfViewer.Outline />);
    await userEvent.click(await screen.findByRole("button", { name: "One and a half" }));
    await waitFor(() => expect(viewer.currentPage).toBe(3));
    await userEvent.click(screen.getByRole("button", { name: "Two" }));
    await waitFor(() => expect(viewer.currentPage).toBe(10));
    expect(viewer.outline).toHaveLength(2);
  });

  it("opens and closes a chapter, and starts closed when the file says so", async () => {
    mockState.outline = [
      item("Closed", { count: -1, items: [item("Hidden")] }),
      item("Open", { count: 1, items: [item("Shown")] }),
    ];
    await start(<RxPdfViewer.Outline />);
    await screen.findByText("Shown");
    expect(screen.queryByText("Hidden")).toBeNull();

    const toggle = screen.getByRole("button", { name: "Show or hide what is in Closed" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Hidden")).toBeInTheDocument();
  });

  it("opens web addresses in a new tab", async () => {
    mockState.outline = [item("Site", { url: "https://example.com/" })];
    await start(<RxPdfViewer.Outline />);
    expect(await screen.findByRole("link", { name: "Site" })).toHaveAttribute("target", "_blank");
  });

  it("says when there is none", async () => {
    await start(<RxPdfViewer.Outline />);
    expect(await screen.findByText("This document has no outline.")).toBeInTheDocument();
    expect(viewer.outline).toEqual([]);
  });

  it("forgets the outline of the previous document", async () => {
    mockState.outline = [item("Old")];
    const { rerender } = await start(<RxPdfViewer.Outline />);
    await screen.findByText("Old");
    mockState.outline = null;
    rerender(
      <RxPdfViewer workerSrc="/w.mjs" documentSrc="/b.pdf">
        <Probe />
        <RxPdfViewer.Outline />
      </RxPdfViewer>
    );
    await waitFor(() => expect(screen.queryByText("Old")).toBeNull());
  });
});
