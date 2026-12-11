import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import PdfViewer from "../components/pdfViewer";
import PdfControl from "../components/pdfControl";
import PdfPageViewer from "../components/pdfPageViewer";
import useRxPdfViewer from "../hooks/useRxPdfViewer";
import { mockState, resetPdfMock } from "./pdfMock";

/**
 * The 1.0.x API. These are smoke tests only — they guard against the old
 * components breaking while the slot API is worked on, nothing more.
 */
describe("PdfViewer (1.0.x API)", () => {
  beforeEach(() => resetPdfMock(3));

  const renderViewer = () =>
    render(<PdfViewer workerSrc="/pdf.worker.min.js" documentSrc="/test.pdf" />);

  it("renders the toolbar and the page canvas", async () => {
    const { container } = renderViewer();

    await waitFor(() => expect(container.querySelector(".toolbar")).toBeInTheDocument());
    expect(container.querySelector(".pdf-viewer canvas")).toBeInTheDocument();
  });

  it("paints the first page", async () => {
    renderViewer();

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 1, scale: 1 }));
  });

  it("shows the total page count in the toolbar", async () => {
    const { container } = renderViewer();

    await waitFor(() => {
      const toolbar = container.querySelector(".toolbar") as HTMLElement;
      expect(toolbar.textContent).toContain("3");
    });
  });

  it("builds a thumbnail for every page", async () => {
    const { container } = renderViewer();

    await waitFor(() => expect(container.querySelectorAll(".pdf-list-item")).toHaveLength(3));
  });

  it("moves to the next page from the toolbar", async () => {
    renderViewer();
    await waitFor(() => expect(mockState.renderCalls.length).toBeGreaterThan(0));

    await userEvent.click(screen.getByTitle("arrow right"));

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 2, scale: 1 }));
  });

  it("zooms from the toolbar", async () => {
    renderViewer();
    await waitFor(() => expect(mockState.renderCalls.length).toBeGreaterThan(0));

    await userEvent.click(screen.getByTitle("plus"));

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 1, scale: 1.5 }));
  });
});

describe("useRxPdfViewer with PdfControl and PdfPageViewer (1.0.x API)", () => {
  beforeEach(() => resetPdfMock(3));

  const Host = () => {
    const pdfViewerHook = useRxPdfViewer({
      workerSrc: "/pdf.worker.min.js",
      documentSrc: "/test.pdf",
    });
    return (
      <div>
        <PdfControl pdfViewerHook={pdfViewerHook} />
        <PdfPageViewer pdfViewerHook={pdfViewerHook} />
      </div>
    );
  };

  it("renders the controls and the page together", async () => {
    const { container } = render(<Host />);

    await waitFor(() => expect(container.querySelector(".toolbar")).toBeInTheDocument());
    expect(container.querySelector("canvas")).toBeInTheDocument();
  });

  it("paints the first page through the hook", async () => {
    render(<Host />);

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 1, scale: 1 }));
  });

  it("still exposes working page controls", async () => {
    render(<Host />);
    await waitFor(() => expect(mockState.renderCalls.length).toBeGreaterThan(0));

    await userEvent.click(screen.getByTitle("arrow right"));

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 2, scale: 1 }));
  });
});
