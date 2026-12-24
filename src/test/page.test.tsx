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
const CurrentPage = () => <span data-testid="page">{useRxPdf().currentPage}</span>;
const waitForLoad = () => waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("5"));

describe("Page slot", () => {
  beforeEach(() => resetPdfMock(5));

  it("renders a canvas and a text layer", async () => {
    const { container } = renderWithViewer(<RxPdfViewer.Page />);

    await waitFor(() => expect(container.querySelector("canvas")).toBeInTheDocument());
    expect(container.querySelector(".rx-pdf-text-layer")).toBeInTheDocument();
  });

  it("paints the first page at scale 1", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
      </>
    );
    await waitForLoad();

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 1, scale: 1 }));
  });

  it("sizes the canvas from the viewport", async () => {
    const { container } = renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
      </>
    );
    await waitForLoad();

    await waitFor(() => expect(container.querySelector("canvas")?.width).toBe(600));
    expect(container.querySelector("canvas")?.height).toBe(800);
  });

  it("repaints when the page changes", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
        <RxPdfViewer.NextPageButton />
      </>
    );
    await waitForLoad();
    await waitFor(() => expect(mockState.renderCalls.length).toBeGreaterThan(0));

    await userEvent.click(screen.getByTitle("Next page"));

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 2, scale: 1 }));
  });

  it("repaints at the new scale when zoomed", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
        <RxPdfViewer.ZoomInButton />
      </>
    );
    await waitForLoad();
    await waitFor(() => expect(mockState.renderCalls.length).toBeGreaterThan(0));

    await userEvent.click(screen.getByTitle("Zoom in"));

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 1, scale: 1.1 }));
  });

  it("sets the scale factor the pdf.js text layer needs", async () => {
    const { container } = renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
      </>,
      { initialScale: 2 }
    );
    await waitForLoad();

    const textLayer = container.querySelector(".rx-pdf-text-layer") as HTMLElement;
    await waitFor(() => expect(textLayer.style.getPropertyValue("--scale-factor")).toBe("2"));
  });

  it("stays on a pinned pageNumber when the current page moves", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page pageNumber={4} />
        <RxPdfViewer.NextPageButton />
      </>
    );
    await waitForLoad();
    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 4, scale: 1 }));

    await userEvent.click(screen.getByTitle("Next page"));

    await waitFor(() => expect(screen.getByTitle("Next page")).toBeEnabled());
    expect(mockState.renderCalls.some((call) => call.pageNumber === 2)).toBe(false);
  });

  it("does not leave stale text behind when the page changes", async () => {
    const { container } = renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
        <RxPdfViewer.NextPageButton />
      </>
    );
    await waitForLoad();
    container.querySelector(".rx-pdf-text-layer")?.append("text from page 1");

    await userEvent.click(screen.getByTitle("Next page"));

    expect(container.querySelector(".rx-pdf-text-layer")?.textContent).toBe("");
  });

  it("keeps the old picture until the new zoom is drawn", async () => {
    const { container } = renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
        <RxPdfViewer.ZoomInButton />
      </>
    );
    await waitForLoad();
    await waitFor(() => expect(container.querySelector('[data-state="ready"]')).toBeInTheDocument());
    const old = container.querySelector("canvas");

    let finish = () => {};
    mockState.renderPromise = new Promise((resolve) => (finish = resolve));
    await userEvent.click(screen.getByTitle("Zoom in"));
    await waitFor(() => expect(mockState.renderCalls).toHaveLength(2));
    expect(container.querySelector("canvas")).toBe(old);

    finish();
    await waitFor(() => expect(container.querySelector("canvas")?.width).toBe(660));
    expect(container.querySelectorAll("canvas")).toHaveLength(1);
  });

  it("does not rebuild the text when zoomed, so a selection survives", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Page />
        <RxPdfViewer.ZoomInButton />
      </>
    );
    await waitForLoad();
    await waitFor(() => expect(mockState.textLayers).toBe(1));

    await userEvent.click(screen.getByTitle("Zoom in"));
    await waitFor(() => expect(mockState.renderCalls).toHaveLength(2));

    expect(mockState.textLayers).toBe(1);
  });

  it("draws more pixels on a denser screen, at the same size on the page", async () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const { container } = renderWithViewer(<RxPdfViewer.Page />);

    await waitFor(() => expect(container.querySelector("canvas")?.width).toBe(1200));
    expect(container.querySelector<HTMLElement>(".rx-pdf-page")?.style.width).toBe("600px");
    vi.unstubAllGlobals();
  });
});

describe("the container prop (portals)", () => {
  beforeEach(() => resetPdfMock(5));

  it("renders a slot into a node outside the React tree", async () => {
    const outside = document.createElement("div");
    outside.id = "legacy-toolbar";
    document.body.appendChild(outside);

    const { container } = renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Toolbar container={outside} />
      </>
    );
    await waitForLoad();

    expect(outside.querySelector("button")).toBeInTheDocument();
    expect(container.querySelector("button")).not.toBeInTheDocument();

    outside.remove();
  });

  it("keeps a portalled slot wired to the same state", async () => {
    const outside = document.createElement("div");
    document.body.appendChild(outside);

    renderWithViewer(
      <>
        <Ready />
        <CurrentPage />
        <RxPdfViewer.NextPageButton container={outside} />
      </>
    );
    await waitForLoad();

    await userEvent.click(screen.getByTitle("Next page"));

    expect(screen.getByTestId("page")).toHaveTextContent("2");

    outside.remove();
  });

  it("renders in place when no container is given", async () => {
    const { container } = renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.NextPageButton />
      </>
    );
    await waitForLoad();

    expect(container.querySelector("button")).toBeInTheDocument();
  });
});
