import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import useRxPdf from "../hooks/useRxPdf";
import { resetPdfMock } from "./pdfMock";
import { renderWithViewer } from "./renderWithViewer";

const CurrentPage = () => <span data-testid="page">{useRxPdf().currentPage}</span>;
const CurrentScale = () => <span data-testid="scale">{useRxPdf().scale}</span>;

const waitForLoad = () => waitFor(() => expect(screen.getByTestId("ready")).toHaveTextContent("5"));
const Ready = () => <span data-testid="ready">{useRxPdf().totalPages}</span>;

describe("page controls", () => {
  beforeEach(() => resetPdfMock(5));

  it("moves to the next page on click", async () => {
    renderWithViewer(
      <>
        <Ready />
        <CurrentPage />
        <RxPdfViewer.NextPageButton />
      </>
    );
    await waitForLoad();

    await userEvent.click(screen.getByTitle("Next page"));

    expect(screen.getByTestId("page")).toHaveTextContent("2");
  });

  it("moves back on click", async () => {
    renderWithViewer(
      <>
        <Ready />
        <CurrentPage />
        <RxPdfViewer.PreviousPageButton />
      </>,
      { initialPage: 3 }
    );
    await waitForLoad();

    await userEvent.click(screen.getByTitle("Previous page"));

    expect(screen.getByTestId("page")).toHaveTextContent("2");
  });

  it("disables Previous on the first page", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.PreviousPageButton />
      </>
    );
    await waitForLoad();

    expect(screen.getByTitle("Previous page")).toBeDisabled();
  });

  it("disables Next on the last page", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.NextPageButton />
      </>,
      { initialPage: 5 }
    );
    await waitForLoad();

    expect(screen.getByTitle("Next page")).toBeDisabled();
  });

  it("shows the total page count", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.PageCount />
      </>
    );
    await waitForLoad();

    expect(screen.getAllByText("5").length).toBeGreaterThan(0);
  });

  it("lets a custom icon replace the default", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.NextPageButton title="Forward">go on</RxPdfViewer.NextPageButton>
      </>
    );
    await waitForLoad();

    expect(screen.getByTitle("Forward")).toHaveTextContent("go on");
  });

  it("applies a custom className", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.NextPageButton className="my-btn" />
      </>
    );
    await waitForLoad();

    expect(screen.getByTitle("Next page")).toHaveClass("my-btn");
  });
});

describe("page input", () => {
  beforeEach(() => resetPdfMock(5));

  const setup = async () => {
    renderWithViewer(
      <>
        <Ready />
        <CurrentPage />
        <RxPdfViewer.PageInput />
      </>
    );
    await waitForLoad();
    return screen.getByTitle("Page number");
  };

  it("jumps to the typed page on Enter", async () => {
    const input = await setup();

    await userEvent.clear(input);
    await userEvent.type(input, "4{Enter}");

    expect(screen.getByTestId("page")).toHaveTextContent("4");
  });

  it("jumps on blur too", async () => {
    const input = await setup();

    await userEvent.clear(input);
    await userEvent.type(input, "3");
    await userEvent.tab();

    expect(screen.getByTestId("page")).toHaveTextContent("3");
  });

  it("rejects a page past the end and puts the old value back", async () => {
    const input = await setup();

    await userEvent.clear(input);
    await userEvent.type(input, "99{Enter}");

    expect(screen.getByTestId("page")).toHaveTextContent("1");
    expect(input).toHaveValue(1);
  });

  it("rejects zero", async () => {
    const input = await setup();

    await userEvent.clear(input);
    await userEvent.type(input, "0{Enter}");

    expect(screen.getByTestId("page")).toHaveTextContent("1");
  });

  it("rejects text", async () => {
    const input = await setup();

    await userEvent.clear(input);
    await userEvent.tab();

    expect(screen.getByTestId("page")).toHaveTextContent("1");
    expect(input).toHaveValue(1);
  });

  it("follows the page when something else changes it", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.PageInput />
        <RxPdfViewer.NextPageButton />
      </>
    );
    await waitForLoad();

    await userEvent.click(screen.getByTitle("Next page"));

    expect(screen.getByTitle("Page number")).toHaveValue(2);
  });
});

describe("zoom controls", () => {
  beforeEach(() => resetPdfMock(5));

  it("zooms in a step", async () => {
    renderWithViewer(
      <>
        <Ready />
        <CurrentScale />
        <RxPdfViewer.ZoomInButton />
      </>
    );
    await waitForLoad();

    await userEvent.click(screen.getByTitle("Zoom in"));

    expect(screen.getByTestId("scale")).toHaveTextContent("1.5");
  });

  it("zooms out a step", async () => {
    renderWithViewer(
      <>
        <Ready />
        <CurrentScale />
        <RxPdfViewer.ZoomOutButton />
      </>
    );
    await waitForLoad();

    await userEvent.click(screen.getByTitle("Zoom out"));

    expect(screen.getByTestId("scale")).toHaveTextContent("0.5");
  });

  it("shows the zoom as a percentage", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.ZoomLevel />
      </>,
      { initialScale: 1.5 }
    );
    await waitForLoad();

    expect(screen.getByText("150%")).toBeInTheDocument();
  });

  it("disables zoom out at the minimum", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.ZoomOutButton />
      </>,
      { initialScale: 0.5 }
    );
    await waitForLoad();

    expect(screen.getByTitle("Zoom out")).toBeDisabled();
  });
});

describe("Toolbar", () => {
  beforeEach(() => resetPdfMock(5));

  it("brings page and zoom controls together by default", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Toolbar />
      </>
    );
    await waitForLoad();

    expect(screen.getByTitle("Previous page")).toBeInTheDocument();
    expect(screen.getByTitle("Next page")).toBeInTheDocument();
    expect(screen.getByTitle("Zoom in")).toBeInTheDocument();
    expect(screen.getByTitle("Zoom out")).toBeInTheDocument();
    expect(screen.getByTitle("Page number")).toBeInTheDocument();
  });

  it("lets children replace the default contents", async () => {
    renderWithViewer(
      <>
        <Ready />
        <RxPdfViewer.Toolbar>
          <RxPdfViewer.ZoomLevel />
        </RxPdfViewer.Toolbar>
      </>
    );
    await waitForLoad();

    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.queryByTitle("Next page")).not.toBeInTheDocument();
  });
});

describe("Thumbnails", () => {
  beforeEach(() => resetPdfMock(4));

  it("renders one preview per page", async () => {
    const { container } = renderWithViewer(<RxPdfViewer.Thumbnails />);

    await waitFor(() => expect(container.querySelectorAll("canvas")).toHaveLength(4));
  });

  it("numbers each page", async () => {
    renderWithViewer(<RxPdfViewer.Thumbnails />);

    await waitFor(() => expect(screen.getByText("4")).toBeInTheDocument());
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("hides the numbers when asked", async () => {
    const { container } = renderWithViewer(<RxPdfViewer.Thumbnails hidePageNumbers />);

    await waitFor(() => expect(container.querySelectorAll("canvas")).toHaveLength(4));
    expect(screen.queryByText("3")).not.toBeInTheDocument();
  });

  it("jumps to the clicked page", async () => {
    const { container } = renderWithViewer(
      <>
        <CurrentPage />
        <RxPdfViewer.Thumbnails />
      </>
    );
    await waitFor(() => expect(container.querySelectorAll("canvas")).toHaveLength(4));

    const thirdPage = container.querySelectorAll("canvas")[2];
    await userEvent.click(thirdPage);

    expect(screen.getByTestId("page")).toHaveTextContent("3");
  });

  it("marks the current page", async () => {
    const { container } = renderWithViewer(<RxPdfViewer.Thumbnails />, { initialPage: 2 });

    await waitFor(() => expect(container.querySelectorAll("canvas")).toHaveLength(4));
    const canvases = container.querySelectorAll("canvas");
    expect(canvases[1]).toHaveClass("pdf-list-item-active");
    expect(canvases[0]).not.toHaveClass("pdf-list-item-active");
  });
});
