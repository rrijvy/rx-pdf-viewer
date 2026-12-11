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
    expect(container.querySelector(".textLayer")).toBeInTheDocument();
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

    const canvas = container.querySelector("canvas") as HTMLCanvasElement;
    await waitFor(() => expect(canvas.width).toBe(600));
    expect(canvas.height).toBe(800);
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

    await waitFor(() => expect(mockState.renderCalls).toContainEqual({ pageNumber: 1, scale: 1.5 }));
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

    const textLayer = container.querySelector(".textLayer") as HTMLElement;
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

    const textLayer = container.querySelector(".textLayer") as HTMLElement;
    textLayer.appendChild(document.createTextNode("text from page 1"));

    await userEvent.click(screen.getByTitle("Next page"));

    await waitFor(() => expect(textLayer.textContent).not.toContain("text from page 1"));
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
