import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import useRxPdf from "../hooks/useRxPdf";
import { mockState, resetPdfMock } from "./pdfMock";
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

    expect(screen.getByTestId("scale")).toHaveTextContent("1.1");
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

    expect(screen.getByTestId("scale")).toHaveTextContent("0.9");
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
      { initialScale: 0.25 }
    );
    await waitForLoad();

    expect(screen.getByTitle("Zoom out")).toBeDisabled();
  });
});

describe("zoom limits and fast input", () => {
  beforeEach(() => resetPdfMock(5));

  const start = async (props: Record<string, unknown> = {}) => {
    let viewer = {} as ReturnType<typeof useRxPdf>;
    const Probe = () => {
      viewer = useRxPdf();
      return null;
    };
    renderWithViewer(
      <>
        <Ready />
        <Probe />
        <RxPdfViewer.Page />
      </>,
      props
    );
    await waitForLoad();
    return () => viewer;
  };

  it("counts every one of several quick steps, even while a page is drawing", async () => {
    mockState.renderPromise = new Promise(() => {});
    const viewer = await start();

    act(() => {
      for (let step = 0; step < 5; step++) viewer().zoomIn();
      for (let step = 0; step < 3; step++) viewer().nextPage();
    });

    expect(viewer().scale).toBe(2);
    expect(viewer().currentPage).toBe(4);
  });

  it("stops at both ends", async () => {
    const viewer = await start();

    act(() => {
      for (let step = 0; step < 20; step++) viewer().zoomIn();
    });
    expect(viewer().scale).toBe(5);
    expect(viewer().canZoomIn).toBe(false);

    act(() => {
      for (let step = 0; step < 20; step++) viewer().zoomOut();
    });
    expect(viewer().scale).toBe(0.25);
    expect(viewer().canZoomOut).toBe(false);
  });

  it("ignores values it cannot use", async () => {
    const viewer = await start();

    act(() => {
      viewer().setScale(0.1);
      viewer().setScale(99);
      viewer().setScale(NaN);
      viewer().goToPage(0);
      viewer().goToPage(6);
      viewer().goToPage(2.5);
    });

    expect(viewer().scale).toBe(1);
    expect(viewer().currentPage).toBe(1);
  });

  it.each([
    [1.13, 1.25, 1.1],
    [0.26, 0.33, 0.25],
    [4.7, 5, 4],
  ])("steps from an odd zoom of %s to the next step up (%s) or down (%s)", async (from, up, down) => {
    const viewer = await start();

    act(() => viewer().setScale(from));
    act(() => viewer().zoomIn());
    expect(viewer().scale).toBe(up);

    act(() => viewer().setScale(from));
    act(() => viewer().zoomOut());
    expect(viewer().scale).toBe(down);
  });

  it("sets and resets an exact zoom", async () => {
    const viewer = await start();

    act(() => viewer().setScale(2.25));
    expect(viewer().scale).toBe(2.25);
    act(() => viewer().resetScale());
    expect(viewer().scale).toBe(1);
  });

  it.each([
    [90, 90],
    [-90, 270],
    [450, 90],
    [360, 0],
  ])("turns a rotation of %i into %i", async (degrees, expected) => {
    const viewer = await start();
    act(() => viewer().setRotation(degrees));
    expect(viewer().rotation).toBe(expected);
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

  const thumbnail = (pageNumber: number) => screen.findByRole("button", { name: `Go to page ${pageNumber}` });

  it("renders one preview per page", async () => {
    const { container } = renderWithViewer(<RxPdfViewer.Thumbnails />);

    await waitFor(() => expect(container.querySelectorAll("canvas")).toHaveLength(4));
  });

  it("numbers each page", async () => {
    renderWithViewer(<RxPdfViewer.Thumbnails />);

    expect(await thumbnail(4)).toHaveTextContent("4");
  });

  it("hides the numbers when asked", async () => {
    renderWithViewer(<RxPdfViewer.Thumbnails hidePageNumbers />);

    expect(await thumbnail(3)).toHaveTextContent("");
  });

  it("jumps to the clicked page, with the mouse or the keyboard", async () => {
    renderWithViewer(
      <>
        <CurrentPage />
        <RxPdfViewer.Thumbnails />
      </>
    );

    await userEvent.click(await thumbnail(3));
    expect(screen.getByTestId("page")).toHaveTextContent("3");

    (await thumbnail(2)).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByTestId("page")).toHaveTextContent("2");
  });

  it("marks the current page", async () => {
    renderWithViewer(<RxPdfViewer.Thumbnails />, { initialPage: 2 });

    expect(await thumbnail(2)).toHaveAttribute("aria-current", "page");
    expect(await thumbnail(1)).not.toHaveAttribute("aria-current");
  });

  it("draws only the previews that are on screen", async () => {
    const observed: { element: Element; show: () => void }[] = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {}
        observe(element: Element) {
          observed.push({ element, show: () => this.callback([{ isIntersecting: true }]) });
        }
        disconnect() {}
      }
    );

    const { container } = renderWithViewer(<RxPdfViewer.Thumbnails />);
    await thumbnail(4);
    expect(container.querySelectorAll("canvas")).toHaveLength(0);

    act(() => observed[1].show());
    await waitFor(() => expect(container.querySelectorAll("canvas")).toHaveLength(1));
    vi.unstubAllGlobals();
  });
});
