import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import { PAGE_GAP } from "../helpers/layout";
import useRxPdf from "../hooks/useRxPdf";
import type { FrameSlotProps, PagesMode, RxPdfContextValue } from "../types";
import { mockState, resetPdfMock } from "./pdfMock";

const ROW = 800 + PAGE_GAP;

let viewer: RxPdfContextValue;
const Probe = () => {
  viewer = useRxPdf();
  return <span data-testid="total">{viewer.totalPages}</span>;
};

type Options = { frame?: FrameSlotProps; mode?: PagesMode; props?: Record<string, unknown> };

const start = async ({ frame = { shortcuts: true }, mode = "scroll", props }: Options = {}) => {
  const result = render(
    <>
      <button type="button">outside</button>
      <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf" {...props}>
        <RxPdfViewer.Frame {...frame}>
          <Probe />
          <input aria-label="notes" />
          <input aria-label="file" type="file" />
          <button type="button">inside</button>
          <RxPdfViewer.FullScreenButton />
          <RxPdfViewer.Pages mode={mode} />
        </RxPdfViewer.Frame>
      </RxPdfViewer>
    </>
  );
  await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent(String(mockState.numPages)));
  const area = result.container.querySelector(".rx-pdf-pages") as HTMLElement;
  return { ...result, area, frame: result.container.querySelector(".rx-pdf-frame") as HTMLElement };
};

/** Returns whether the browser's own reaction to the key was replaced. */
const press = (key: string, init: KeyboardEventInit = {}, target: Element = document.activeElement ?? document.body) =>
  !fireEvent.keyDown(target, { key, ...init });

const ctrl = { ctrlKey: true };

const wheel = (target: Element, init: WheelEventInit & { clientX?: number; clientY?: number }) => {
  const event = createEvent.wheel(target, { ctrlKey: true, ...init });
  fireEvent(target, event);
  return event.defaultPrevented;
};

describe("Frame", () => {
  beforeEach(() => {
    resetPdfMock(50);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(700);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("shortcuts", () => {
    it("are off by default", async () => {
      const { area } = await start({ frame: {} });
      act(() => area.focus());

      expect(press("ArrowRight")).toBe(false);
      expect(press("+", ctrl)).toBe(false);
      expect(wheel(area, { deltaY: -100 })).toBe(false);
      expect(viewer.currentPage).toBe(1);
      expect(viewer.scale).toBe(1);
    });

    it("zoom in, out and back", async () => {
      const { area } = await start();
      act(() => area.focus());

      expect(press("+", ctrl)).toBe(true);
      expect(viewer.scale).toBe(1.1);
      press("=", ctrl);
      expect(viewer.scale).toBe(1.25);
      press("-", ctrl);
      expect(viewer.scale).toBe(1.1);
      press("0", ctrl);
      expect(viewer.scale).toBe(1);
      press("+", { metaKey: true });
      expect(viewer.scale).toBe(1.1);
    });

    it("switch the fit and rotate", async () => {
      const { area } = await start();
      act(() => area.focus());

      press("\\", ctrl);
      expect(viewer.fit).toBe("page");
      press("\\", ctrl);
      expect(viewer.fit).toBe("width");
      press("]", ctrl);
      expect(viewer.rotation).toBe(90);
      press("[", ctrl);
      press("[", ctrl);
      expect(viewer.rotation).toBe(270);
    });

    it("change the page", async () => {
      const { area } = await start();
      act(() => area.focus());

      press("ArrowRight");
      press("ArrowRight");
      expect(viewer.currentPage).toBe(3);
      press("ArrowLeft");
      expect(viewer.currentPage).toBe(2);
      press("End");
      expect(viewer.currentPage).toBe(50);
      press("Home");
      expect(viewer.currentPage).toBe(1);
    });

    it("scroll sideways instead when the page is wider than the screen", async () => {
      const { area } = await start();
      vi.spyOn(area, "scrollWidth", "get").mockReturnValue(1500);

      act(() => screen.getByText("inside").focus());
      expect(press("ArrowRight")).toBe(true);
      expect(area.scrollLeft).toBeGreaterThan(0);

      act(() => area.focus());
      expect(press("ArrowRight")).toBe(false);
      expect(viewer.currentPage).toBe(1);
    });

    it("scroll the pages when the focus is elsewhere in the viewer, and leave it to the browser otherwise", async () => {
      const { area } = await start();
      act(() => screen.getByText("inside").focus());

      expect(press("ArrowDown")).toBe(true);
      expect(area.scrollTop).toBe(40);
      press("PageDown");
      expect(area.scrollTop).toBeGreaterThan(600);
      press("PageUp");
      press("ArrowUp");
      expect(area.scrollTop).toBe(0);

      act(() => area.focus());
      expect(press("ArrowDown")).toBe(false);
      expect(press(" ")).toBe(false);
    });

    it("leave Space to a focused button", async () => {
      const { area } = await start();
      act(() => screen.getByText("inside").focus());

      expect(press(" ")).toBe(false);
      expect(area.scrollTop).toBe(0);
    });

    it("do nothing while someone types, or for other key combinations", async () => {
      const { area } = await start();
      act(() => screen.getByLabelText("notes").focus());
      expect(press("ArrowRight")).toBe(false);
      expect(press("+", ctrl)).toBe(false);

      act(() => area.focus());
      expect(press("ArrowRight", { altKey: true })).toBe(false);
      expect(press("ArrowRight", ctrl)).toBe(false);
      expect(press("ArrowRight", { shiftKey: true })).toBe(false);
      expect(viewer.currentPage).toBe(1);
    });

    it("still work after picking a file", async () => {
      await start();
      act(() => screen.getByLabelText("file").focus());
      press("ArrowRight");
      expect(viewer.currentPage).toBe(2);
    });

    it("only act while the viewer was used last", async () => {
      await start();
      press("ArrowRight", {}, document.body);
      expect(viewer.currentPage).toBe(1);

      // A button that becomes disabled drops the focus to the page.
      const inside = screen.getByText("inside");
      act(() => inside.focus());
      act(() => inside.blur());
      press("ArrowRight", {}, document.body);
      expect(viewer.currentPage).toBe(2);

      fireEvent.pointerDown(document.body);
      press("ArrowRight", {}, document.body);
      act(() => screen.getByText("outside").focus());
      press("ArrowRight");
      expect(viewer.currentPage).toBe(2);
    });

    it("respect an app that already handled the key", async () => {
      const { area } = await start();
      area.addEventListener("keydown", (event) => event.preventDefault());
      act(() => area.focus());
      press("ArrowRight");
      expect(viewer.currentPage).toBe(1);
    });

    it("can be ready without a click", async () => {
      const { frame } = await start({ frame: { shortcuts: true, autoFocus: true } });
      expect(frame).toHaveFocus();
      press("ArrowRight");
      expect(viewer.currentPage).toBe(2);
    });
  });

  describe("Ctrl + wheel", () => {
    it("keeps the point under the pointer in place", async () => {
      const { area } = await start({ props: { initialScale: 2 } });
      area.scrollTop = (1600 + PAGE_GAP) * 9 + PAGE_GAP + 400;
      fireEvent.scroll(area);

      expect(wheel(area, { deltaY: -100, clientX: 500, clientY: 300 })).toBe(true);
      await waitFor(() => expect(viewer.scale).toBeCloseTo(2 * Math.exp(0.1)));

      const height = Math.floor(800 * viewer.scale);
      const pointer = (height + PAGE_GAP) * 9 + PAGE_GAP + (700 / 1600) * height;
      expect(area.scrollTop).toBeCloseTo(pointer - 300);
    });

    it("counts every step, and stops at the limits", async () => {
      const { area } = await start();
      for (let i = 0; i < 5; i++) wheel(area, { deltaY: 100 });
      await waitFor(() => expect(viewer.scale).toBeCloseTo(Math.exp(-0.5)));

      for (let i = 0; i < 40; i++) wheel(area, { deltaY: 100 });
      await waitFor(() => expect(viewer.scale).toBe(0.25));
      expect(wheel(area, { deltaY: 100 })).toBe(true);
    });

    it("zooms gently with a trackpad", async () => {
      const { area } = await start();
      wheel(area, { deltaY: -2 });
      await waitFor(() => expect(viewer.scale).toBeCloseTo(1.02));
    });

    it("also zooms the document, not the browser, over the rest of the frame", async () => {
      await start();
      expect(wheel(screen.getByText("inside"), { deltaY: -100 })).toBe(true);
      await waitFor(() => expect(viewer.scale).toBeGreaterThan(1));
    });

    it("does not draw every step of a continuous zoom", async () => {
      const { area } = await start();
      await waitFor(() => expect(area.querySelectorAll('[data-state="ready"]')).toHaveLength(2));
      mockState.renderCalls = [];
      for (let i = 1; i <= 20; i++) {
        wheel(area, { deltaY: -2 });
        await waitFor(() => expect(viewer.scale).toBeCloseTo(Math.exp(0.02 * i)));
      }

      await waitFor(() => expect(mockState.renderCalls.at(-1)?.scale).toBeCloseTo(Math.exp(0.4)));
      expect(mockState.renderCalls.length).toBeLessThan(10);
    });

    it("leaves a plain wheel alone", async () => {
      const { area } = await start();
      expect(wheel(area, { deltaY: -100, ctrlKey: false })).toBe(false);
      expect(viewer.scale).toBe(1);
    });

    it("reports the page that ends up on screen", async () => {
      const { area } = await start();
      area.scrollTop = ROW * 9;
      fireEvent.scroll(area);
      for (let i = 0; i < 12; i++) {
        wheel(area, { deltaY: 100, clientX: 500, clientY: 699 });
        await waitFor(() => expect(viewer.scale).toBeCloseTo(Math.exp(-0.1 * (i + 1))));
      }
      expect(viewer.currentPage).toBe(9);
    });
  });

  describe("full screen", () => {
    let current: Element | null;
    const change = (element: Element | null) => {
      current = element;
      act(() => void document.dispatchEvent(new Event("fullscreenchange")));
    };

    beforeEach(() => {
      current = null;
      Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: true });
      Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => current });
      document.exitFullscreen = vi.fn(async () => change(null));
      HTMLElement.prototype.requestFullscreen = vi.fn(async function (this: HTMLElement) {
        change(this);
      });
    });
    afterEach(() => {
      for (const name of ["fullscreenEnabled", "fullscreenElement", "exitFullscreen"])
        Reflect.deleteProperty(document, name);
      Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
    });

    it("covers the frame, and comes back", async () => {
      const { frame } = await start();
      await userEvent.click(screen.getByTitle("Full screen"));
      expect(current).toBe(frame);
      expect(viewer.isFullScreen).toBe(true);

      await userEvent.click(screen.getByTitle("Exit full screen"));
      expect(viewer.isFullScreen).toBe(false);
    });

    it("notices when the reader leaves with Escape", async () => {
      await start();
      await userEvent.click(screen.getByTitle("Full screen"));
      change(null);
      expect(viewer.isFullScreen).toBe(false);
    });

    it("has a shortcut", async () => {
      const { area } = await start();
      act(() => area.focus());
      expect(press("f")).toBe(true);
      expect(viewer.isFullScreen).toBe(true);
    });

    it("survives a browser that refuses", async () => {
      HTMLElement.prototype.requestFullscreen = vi.fn(() => Promise.reject(new TypeError("no")));
      await start();
      await userEvent.click(screen.getByTitle("Full screen"));
      expect(viewer.isFullScreen).toBe(false);
    });

    it("is unavailable without a frame or without browser support", async () => {
      const { unmount } = render(
        <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf">
          <Probe />
          <RxPdfViewer.FullScreenButton />
        </RxPdfViewer>
      );
      await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("50"));
      expect(screen.getByTitle("Full screen")).toBeDisabled();
      unmount();

      Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: false });
      const { area } = await start();
      act(() => area.focus());
      expect(screen.getByTitle("Full screen")).toBeDisabled();
      expect(press("f")).toBe(false);
    });
  });
});

describe("rotate button", () => {
  beforeEach(() => resetPdfMock(3));

  it("turns either way", async () => {
    render(
      <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf">
        <Probe />
        <RxPdfViewer.RotateButton />
        <RxPdfViewer.RotateButton direction="left" />
      </RxPdfViewer>
    );
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("3"));

    fireEvent.click(screen.getByTitle("Rotate right"));
    expect(viewer.rotation).toBe(90);
    fireEvent.click(screen.getByTitle("Rotate left"));
    fireEvent.click(screen.getByTitle("Rotate left"));
    expect(viewer.rotation).toBe(270);

    act(() => {
      viewer.rotateRight();
      viewer.rotateRight();
    });
    expect(viewer.rotation).toBe(90);
  });
});

describe("zoom box", () => {
  beforeEach(() => resetPdfMock(3));

  const box = () => screen.getByTitle("Zoom") as HTMLInputElement;
  const start = async (props: Record<string, unknown> = {}) => {
    render(
      <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf" {...props}>
        <Probe />
        <RxPdfViewer.ZoomControls />
      </RxPdfViewer>
    );
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("3"));
  };

  it.each([
    ["130", 1.3],
    ["130%", 1.3],
    [" 87,5 % ", 0.875],
    ["9000", 5],
    ["3", 0.25],
  ])("accepts %j", async (typed, scale) => {
    await start();
    await userEvent.clear(box());
    await userEvent.type(box(), `${typed}{Enter}`);

    expect(viewer.scale).toBeCloseTo(scale);
    expect(box()).toHaveValue(`${Math.round(scale * 100)}%`);
  });

  it.each(["", "abc", "0", "-50"])("puts the old zoom back for %j", async (typed) => {
    await start();
    fireEvent.change(box(), { target: { value: typed } });
    fireEvent.blur(box());

    expect(viewer.scale).toBe(1);
    expect(box()).toHaveValue("100%");
  });

  it("gives up on Escape", async () => {
    await start();
    await userEvent.type(box(), "7{Escape}");
    expect(box()).toHaveValue("100%");
    fireEvent.blur(box());
    expect(viewer.scale).toBe(1);
  });

  it("does not round the zoom when nothing was typed", async () => {
    await start({ initialScale: 1.234 });
    fireEvent.focus(box());
    fireEvent.keyDown(box(), { key: "Enter" });
    fireEvent.blur(box());
    expect(viewer.scale).toBe(1.234);
  });

  it("follows the zoom", async () => {
    await start();
    act(() => viewer.setScale(2));
    expect(box()).toHaveValue("200%");
  });
});
