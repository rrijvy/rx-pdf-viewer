import { act, type ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PdfViewer from "./pdfViewer";

// Real PDF rendering needs a working canvas 2d context, which jsdom doesn't
// provide without an optional native backend pdfjs-dist doesn't require (the
// same limitation P0/P1/P3 hit against the real browser pane). So this mocks
// the pdf.ts module boundary instead of fighting the environment, and only
// asserts on what's genuinely observable: the toolbar mounting with the right
// accessible names, thumbnail count, and click -> pdfjsLib.getPage wiring.
const { TOTAL_PAGES, getPageMock, getDocumentMock } = vi.hoisted(() => {
  const TOTAL_PAGES = 3;
  const getPageMock = vi.fn((_pageNum: number) =>
    Promise.resolve({
      getViewport: () => ({ width: 100, height: 100 }),
      render: () => ({ promise: Promise.resolve(), cancel: vi.fn() }),
      getTextContent: () => Promise.resolve({ items: [] }),
    })
  );
  const getDocumentMock = vi.fn(() => ({
    promise: Promise.resolve({ numPages: TOTAL_PAGES, getPage: getPageMock }),
    destroy: vi.fn(),
  }));
  return { TOTAL_PAGES, getPageMock, getDocumentMock };
});

vi.mock("../pdf", () => ({
  default: {
    GlobalWorkerOptions: {},
    getDocument: getDocumentMock,
    TextLayer: vi.fn().mockImplementation(() => ({ render: () => Promise.resolve() })),
  },
  toDocumentInitParameters: (src: unknown) => ({ url: src }),
}));

const renderAndWaitForLoad = async (props: Partial<ComponentProps<typeof PdfViewer>> = {}) => {
  const utils = render(<PdfViewer workerSrc="worker.js" documentSrc="doc.pdf" {...props} />);
  await waitFor(() => {
    expect(utils.container.querySelectorAll(".pdf-list-item")).toHaveLength(TOTAL_PAGES);
  });
  return utils;
};

describe("PdfViewer", () => {
  beforeEach(() => {
    getPageMock.mockClear();
    getDocumentMock.mockClear();
  });

  it("mounts, loads the document, and renders an accessible toolbar", async () => {
    const { container } = await renderAndWaitForLoad();
    const toolbar = within(container.querySelector(".toolbar") as HTMLElement);

    expect(toolbar.getByText(TOTAL_PAGES.toString())).toBeInTheDocument();
    expect(toolbar.getByRole("button", { name: "Previous page" })).toBeInTheDocument();
    expect(toolbar.getByRole("button", { name: "Next page" })).toBeInTheDocument();
    expect(toolbar.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    expect(toolbar.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
    expect(toolbar.getByLabelText(/page number/i)).toBeInTheDocument();
  });

  it("renders one thumbnail per page", async () => {
    const { container } = await renderAndWaitForLoad();
    expect(container.querySelectorAll(".pdf-list-item")).toHaveLength(TOTAL_PAGES);
  });

  it("requests the next page from the document when Next is clicked", async () => {
    await renderAndWaitForLoad();
    const callsForPageTwoBeforeClick = getPageMock.mock.calls.filter((call) => call[0] === 2).length;

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));

    await waitFor(() => {
      const callsForPageTwoAfterClick = getPageMock.mock.calls.filter((call) => call[0] === 2).length;
      expect(callsForPageTwoAfterClick).toBe(callsForPageTwoBeforeClick + 1);
    });
  });

  it("hides the toolbar when showToolbar is false", async () => {
    await renderAndWaitForLoad({ showToolbar: false });
    expect(screen.queryByRole("button", { name: "Next page" })).not.toBeInTheDocument();
  });

  it("renders the document name when provided", async () => {
    await renderAndWaitForLoad({ documentName: "report.pdf" });
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
  });

  it("calls onError, rather than failing silently, when the document fails to load", async () => {
    const loadError = new Error("Invalid PDF structure.");
    getDocumentMock.mockImplementationOnce(() => ({
      promise: Promise.reject(loadError),
      destroy: vi.fn(),
    }));
    const onError = vi.fn();

    render(<PdfViewer workerSrc="worker.js" documentSrc="corrupt.pdf" onError={onError} />);

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(loadError);
    });
  });

  it("does not call onError for a load aborted by its own cleanup (e.g. a fast document switch)", async () => {
    getDocumentMock.mockImplementationOnce(() => ({
      promise: Promise.reject(new Error("Loading aborted")),
      destroy: vi.fn(),
    }));
    const onError = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<PdfViewer workerSrc="worker.js" documentSrc="doc.pdf" onError={onError} />);

    // There's no positive UI change to wait for here — that's the point, it
    // should stay silent — so just give the already-rejected promise's
    // microtask chain (inside the component's try/catch) room to run.
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onError).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
