import { StrictMode, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import useRxPdf from "../hooks/useRxPdf";
import { RxPdfContextValue } from "../types";
import { mockState, resetPdfMock } from "./pdfMock";

let viewer: RxPdfContextValue;
const Probe = () => {
  viewer = useRxPdf();
  return <span data-testid="total">{viewer.totalPages}</span>;
};
const waitForTotal = (total: number) =>
  waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent(String(total)));

const workerSrc = "/pdf.worker.min.mjs";
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));

describe("changing the document", () => {
  beforeEach(() => resetPdfMock(5));

  const view = (documentSrc: string, props: Record<string, unknown> = {}) => (
    <RxPdfViewer workerSrc={workerSrc} documentSrc={documentSrc} {...props}>
      <Probe />
      <RxPdfViewer.Page />
    </RxPdfViewer>
  );

  it("starts a new document on its first page", async () => {
    const { rerender } = render(view("/long.pdf"));
    await waitForTotal(5);
    act(() => viewer.goToPage(5));
    expect(viewer.currentPage).toBe(5);

    mockState.numPages = 2;
    rerender(view("/short.pdf"));
    await waitForTotal(2);

    expect(viewer.currentPage).toBe(1);
    act(() => viewer.nextPage());
    expect(viewer.currentPage).toBe(2);
  });

  it("keeps the zoom", async () => {
    const { rerender } = render(view("/a.pdf"));
    await waitForTotal(5);
    act(() => viewer.setScale(2));

    mockState.numPages = 2;
    rerender(view("/b.pdf"));
    await waitForTotal(2);

    expect(viewer.scale).toBe(2);
  });

  it("takes the old page away when the new document fails", async () => {
    const { rerender, container } = render(view("/a.pdf"));
    await waitForTotal(5);
    expect(container.querySelector(".rx-pdf-page")).toBeInTheDocument();

    mockState.failWith = new Error("broken");
    rerender(view("/b.pdf"));
    await waitFor(() => expect(viewer.error).toBeDefined());

    expect(container.querySelector(".rx-pdf-page")).not.toBeInTheDocument();
  });
});

describe("starting values", () => {
  beforeEach(() => resetPdfMock(3));

  const start = async (props: Record<string, unknown>) => {
    render(
      <RxPdfViewer workerSrc={workerSrc} documentSrc="/a.pdf" {...props}>
        <Probe />
      </RxPdfViewer>
    );
    await waitForTotal(3);
  };

  it.each([
    [9, 3],
    [0, 1],
    [-4, 1],
    [2.7, 2],
    [NaN, 1],
  ])("turns initialPage %s into page %s of 3", async (initialPage, expected) => {
    await start({ initialPage });
    expect(viewer.currentPage).toBe(expected);
  });

  it.each([
    [0.1, 0.25],
    [99, 5],
    [NaN, 1],
    [1.25, 1.25],
  ])("turns initialScale %s into %s", async (initialScale, expected) => {
    await start({ initialScale });
    expect(viewer.scale).toBe(expected);
  });
});

describe("when the document is loaded again", () => {
  beforeEach(() => resetPdfMock(3));

  it("does not reload for a new URL object with the same address", async () => {
    const App = () => {
      const [, setLoads] = useState(0);
      return (
        <RxPdfViewer
          workerSrc={workerSrc}
          documentSrc={new URL("https://example.com/a.pdf")}
          onDocumentLoad={() => setLoads((loads) => Math.min(loads + 1, 10))}
        >
          <Probe />
        </RxPdfViewer>
      );
    };
    render(<App />);
    await waitForTotal(3);
    await settle();

    expect(mockState.documentRequests).toBe(1);
  });

  it("does not reload for a new but equal documentOptions object", async () => {
    const view = () => (
      <RxPdfViewer workerSrc={workerSrc} documentSrc="/a.pdf" documentOptions={{ cMapUrl: "/cmaps/" }}>
        <Probe />
      </RxPdfViewer>
    );
    const { rerender } = render(view());
    await waitForTotal(3);
    rerender(view());
    await settle();

    expect(mockState.documentRequests).toBe(1);
    expect(mockState.lastDocumentParameters).toEqual({ url: "/a.pdf", cMapUrl: "/cmaps/" });
  });

  it("gives pdf.js its own copy of a buffer each time under StrictMode", async () => {
    const buffer = new ArrayBuffer(8);
    render(
      <StrictMode>
        <RxPdfViewer workerSrc={workerSrc} documentSrc={buffer}>
          <Probe />
        </RxPdfViewer>
      </StrictMode>
    );
    await waitForTotal(3);

    expect(mockState.documentRequests).toBe(2);
    expect((mockState.lastDocumentParameters as { data: ArrayBuffer }).data).not.toBe(buffer);
  });
});

describe("callbacks", () => {
  beforeEach(() => resetPdfMock(3));

  it.each([
    ["onDocumentLoad", undefined],
    ["onError", new Error("broken")],
  ])("calls the newest %s", async (name, failure) => {
    mockState.failWith = failure;
    const older = vi.fn();
    const newer = vi.fn();
    const view = (callback: () => void) => (
      <RxPdfViewer workerSrc={workerSrc} documentSrc="/a.pdf" {...{ [name]: callback }}>
        <Probe />
      </RxPdfViewer>
    );
    const { rerender } = render(view(older));
    rerender(view(newer));

    await waitFor(() => expect(newer).toHaveBeenCalledTimes(1));
    expect(older).not.toHaveBeenCalled();
  });
});

describe("drawing", () => {
  beforeEach(() => resetPdfMock(3));

  it("cancels the drawing when a Page is removed, and keeps working", async () => {
    mockState.renderPromise = new Promise(() => {});
    const view = (showPage: boolean) => (
      <RxPdfViewer workerSrc={workerSrc} documentSrc="/a.pdf">
        <Probe />
        {showPage && <RxPdfViewer.Page />}
      </RxPdfViewer>
    );
    const { rerender } = render(view(true));
    await waitFor(() => expect(mockState.renderCalls).toHaveLength(1));

    rerender(view(false));

    expect(mockState.cancelled).toBe(1);
    act(() => viewer.nextPage());
    expect(viewer.currentPage).toBe(2);
  });

  it("reports a page that cannot be drawn", async () => {
    mockState.renderPromise = Promise.reject(new Error("bad page"));
    // The page is drawn later, and until then Node would call this rejection unhandled.
    mockState.renderPromise.catch(() => {});
    const onPageError = vi.fn();
    const { container } = render(
      <RxPdfViewer workerSrc={workerSrc} documentSrc="/a.pdf" onPageError={onPageError}>
        <RxPdfViewer.Page pageNumber={2} />
      </RxPdfViewer>
    );

    await waitFor(() => expect(onPageError).toHaveBeenCalledWith(new Error("bad page"), 2));
    await waitFor(() =>
      expect(container.querySelector("[data-page-number]")).toHaveAttribute("data-state", "error")
    );
  });

  it("shows nothing for a page past the end", async () => {
    const { container } = render(
      <RxPdfViewer workerSrc={workerSrc} documentSrc="/a.pdf">
        <Probe />
        <RxPdfViewer.Page pageNumber={4} />
      </RxPdfViewer>
    );
    await waitForTotal(3);
    expect(container.querySelector(".rx-pdf-page")).not.toBeInTheDocument();
  });

  it("passes the page's user unit to the text layer", async () => {
    mockState.userUnit = 2;
    const { container } = render(
      <RxPdfViewer workerSrc={workerSrc} documentSrc="/a.pdf">
        <RxPdfViewer.Page />
      </RxPdfViewer>
    );

    await waitFor(() =>
      expect(
        container.querySelector<HTMLElement>(".rx-pdf-text-layer")?.style.getPropertyValue("--user-unit")
      ).toBe("2")
    );
  });
});
