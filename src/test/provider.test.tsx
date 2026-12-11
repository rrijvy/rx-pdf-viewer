import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import useRxPdf from "../hooks/useRxPdf";
import { mockState, resetPdfMock } from "./pdfMock";
import { renderWithViewer } from "./renderWithViewer";

/** Prints the context so a test can assert on it as text. */
const StateProbe = () => {
  const { currentPage, totalPages, scale, isLoading, error } = useRxPdf();
  return (
    <div>
      <span data-testid="page">{currentPage}</span>
      <span data-testid="total">{totalPages}</span>
      <span data-testid="scale">{scale}</span>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="error">{error ? error.message : "none"}</span>
    </div>
  );
};

describe("RxPdfViewer provider", () => {
  beforeEach(() => resetPdfMock(5));

  it("renders only its children, no layout of its own", async () => {
    const { container } = renderWithViewer(<p>just me</p>);
    await waitFor(() => expect(container.textContent).toContain("just me"));
    expect(container.firstElementChild?.tagName).toBe("P");
    expect(container.children).toHaveLength(1);
  });

  it("loads the document and publishes the page count", async () => {
    renderWithViewer(<StateProbe />);
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("5"));
    expect(screen.getByTestId("page")).toHaveTextContent("1");
    expect(screen.getByTestId("scale")).toHaveTextContent("1");
  });

  it("clears the loading flag once the document arrives", async () => {
    renderWithViewer(<StateProbe />);
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));
    expect(screen.getByTestId("error")).toHaveTextContent("none");
  });

  it("honours initialPage and initialScale", async () => {
    renderWithViewer(<StateProbe />, { initialPage: 3, initialScale: 1.5 });
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("5"));
    expect(screen.getByTestId("page")).toHaveTextContent("3");
    expect(screen.getByTestId("scale")).toHaveTextContent("1.5");
  });

  it("calls onDocumentLoad with the document", async () => {
    const onDocumentLoad = vi.fn();
    renderWithViewer(<StateProbe />, { onDocumentLoad });
    await waitFor(() => expect(onDocumentLoad).toHaveBeenCalledTimes(1));
    expect(onDocumentLoad.mock.calls[0][0]).toMatchObject({ numPages: 5 });
  });

  describe("when the document fails to load", () => {
    it("exposes the error and calls onError", async () => {
      mockState.failWith = new Error("404 not found");
      const onError = vi.fn();

      renderWithViewer(<StateProbe />, { onError });

      await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent("404 not found"));
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
      expect(onError).toHaveBeenCalledTimes(1);
    });

    it("leaves the page count at zero", async () => {
      mockState.failWith = new Error("broken");
      renderWithViewer(<StateProbe />);
      await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent("broken"));
      expect(screen.getByTestId("total")).toHaveTextContent("0");
    });
  });

  it("destroys the document on unmount so the worker is released", async () => {
    const view = renderWithViewer(<StateProbe />);
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("5"));
    view.unmount();
    await waitFor(() => expect(mockState.destroyed).toBeGreaterThan(0));
  });
});

describe("useRxPdf", () => {
  beforeEach(() => resetPdfMock(5));

  it("throws a clear error when used outside the provider", () => {
    const Orphan = () => {
      useRxPdf();
      return null;
    };
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Orphan />)).toThrow(/must be called inside <RxPdfViewer>/);

    quiet.mockRestore();
  });

  it("gives the same action identities across re-renders", async () => {
    const seen: unknown[] = [];
    const Probe = () => {
      const { nextPage, totalPages } = useRxPdf();
      seen.push(nextPage);
      return <span data-testid="total">{totalPages}</span>;
    };

    renderWithViewer(<Probe />);
    await waitFor(() => expect(screen.getByTestId("total")).toHaveTextContent("5"));

    expect(new Set(seen).size).toBe(1);
  });
});
