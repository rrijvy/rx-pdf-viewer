import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import useRxPdf from "../hooks/useRxPdf";
import { mockState, resetPdfMock } from "./pdfMock";
import { renderWithViewer } from "./renderWithViewer";

const Ready = () => <span data-testid="ready">{useRxPdf().totalPages}</span>;
const waitForLoad = () => waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("5"));

describe("pdf.js 6 call shapes", () => {
  beforeEach(() => resetPdfMock(5));

  it("asks for the document with a parameters object, not a bare string", async () => {
    renderWithViewer(<Ready />);
    await waitForLoad();

    expect(mockState.lastDocumentParameters).toEqual({ url: "/test.pdf" });
  });

  it("passes an ArrayBuffer as data", async () => {
    const buffer = new ArrayBuffer(8);
    renderWithViewer(<Ready />, { documentSrc: buffer });
    await waitForLoad();

    expect(mockState.lastDocumentParameters).toEqual({ data: buffer });
  });

  it("builds a TextLayer for the rendered page", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
      </>
    );
    await waitForLoad();

    await waitFor(() => expect(mockState.textLayers).toBeGreaterThan(0));
  });

  it("builds a fresh TextLayer on every page change", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
        <RxPdfViewer.NextPageButton />
      </>
    );
    await waitForLoad();
    await waitFor(() => expect(mockState.textLayers).toBe(1));

    await userEvent.click(screen.getByTitle("Next page"));

    await waitFor(() => expect(mockState.textLayers).toBe(2));
  });

  it("sizes the text layer through setLayerDimensions", async () => {
    const { container } = renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
      </>,
      { initialScale: 1.5 }
    );
    await waitForLoad();

    const textLayer = container.querySelector(".rx-pdf-text-layer") as HTMLElement;
    await waitFor(() => expect(textLayer.style.width).toBe("600px"));
    expect(textLayer.style.getPropertyValue("--scale-factor")).toBe("1.5");
  });

  it("destroys the loading task, not the document, on unmount", async () => {
    const view = renderWithViewer(<Ready />);
    await waitForLoad();

    view.unmount();

    await waitFor(() => expect(mockState.destroyed).toBe(1));
  });
});
