import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { render } from "@testing-library/react";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import PdfViewerScroll from "../components/pdfViewerScroll";
import { mockState, resetPdfMock } from "./pdfMock";

const renderScroll = (props: Record<string, unknown> = {}) =>
  render(<PdfViewerScroll workerSrc="/pdf.worker.min.js" documentSrc="/test.pdf" {...props} />);

describe("PdfViewerScroll", () => {
  beforeEach(() => resetPdfMock(3));

  it("lays out one canvas per page", async () => {
    const { container } = renderScroll();

    await waitFor(() => expect(container.querySelectorAll("canvas")).toHaveLength(3));
  });

  it("gives every page its own text layer", async () => {
    const { container } = renderScroll();

    await waitFor(() => expect(container.querySelectorAll(".textLayer")).toHaveLength(3));
  });

  it("paints every page", async () => {
    renderScroll();

    await waitFor(() => expect(mockState.renderCalls).toHaveLength(3));
    expect(mockState.renderCalls.map((call) => call.pageNumber)).toEqual([1, 2, 3]);
  });

  it("honours the scale prop", async () => {
    renderScroll({ scale: 1.5 });

    await waitFor(() => expect(mockState.renderCalls).toHaveLength(3));
    expect(mockState.renderCalls.every((call) => call.scale === 1.5)).toBe(true);
  });

  it("numbers the pages", async () => {
    const { container } = renderScroll();

    await waitFor(() => expect(container.querySelectorAll(".pdf-scroll-page-number")).toHaveLength(3));
    expect(container.querySelectorAll(".pdf-scroll-page-number")[2].textContent).toBe("3");
  });

  it("releases the document on unmount", async () => {
    const view = renderScroll();
    await waitFor(() => expect(mockState.renderCalls.length).toBeGreaterThan(0));

    view.unmount();

    await waitFor(() => expect(mockState.destroyed).toBeGreaterThan(0));
  });
});
