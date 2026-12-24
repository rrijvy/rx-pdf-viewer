import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../pdf", async () => {
  const { pdfjsMock } = await import("./pdfMock");
  return { default: pdfjsMock };
});

import RxPdfViewer from "../components/rxPdfViewer";
import useRxPdf from "../hooks/useRxPdf";
import type { RxPdfContextValue } from "../types";
import { mockState, resetPdfMock } from "./pdfMock";

let viewer: RxPdfContextValue;
const Probe = () => {
  viewer = useRxPdf();
  return null;
};

const onError = vi.fn();
const view = (slots: React.ReactNode, props = {}) => (
  <RxPdfViewer workerSrc="/w.mjs" documentSrc="/files/report.pdf" onError={onError} {...props}>
    <RxPdfViewer.Frame shortcuts autoFocus>
      <Probe />
      <input aria-label="notes" />
      {slots}
    </RxPdfViewer.Frame>
  </RxPdfViewer>
);
const loaded = () => waitFor(() => expect(viewer.pdf).toBeDefined());

beforeEach(() => resetPdfMock(3));
afterEach(() => {
  vi.restoreAllMocks();
});

describe("password-protected files", () => {
  beforeEach(() => {
    mockState.password = "open";
  });
  const box = () => screen.findByLabelText("Password");

  it("asks for the password, again when it is wrong, and then opens", async () => {
    render(view(<RxPdfViewer.PasswordForm />));
    await box();
    expect(viewer.isLoading).toBe(true);
    expect(viewer.passwordRequest).toBe("needed");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await box()).toHaveFocus();

    await userEvent.type(await box(), "nope{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("wrong");
    expect(viewer.passwordRequest).toBe("wrong");
    expect(await box()).toHaveValue("");

    await userEvent.type(await box(), "open");
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await loaded();
    expect(viewer.totalPages).toBe(3);
    expect(viewer.passwordRequest).toBeUndefined();
    expect(screen.queryByLabelText("Password")).toBeNull();
    expect(onError).not.toHaveBeenCalled();
  });

  it("fails as before when there is nowhere to type it", async () => {
    render(view(null));
    await waitFor(() => expect(viewer.error?.name).toBe("PasswordException"));
    expect(viewer.isLoading).toBe(false);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("does not take the focus from a field outside the viewer", async () => {
    render(
      <>
        <input aria-label="elsewhere" autoFocus />
        <RxPdfViewer workerSrc="/w.mjs" documentSrc="/a.pdf">
          <RxPdfViewer.PasswordForm />
        </RxPdfViewer>
      </>
    );
    await box();
    expect(screen.getByLabelText("elsewhere")).toHaveFocus();
  });

  it("stops asking when another file opens", async () => {
    const { rerender } = render(view(<RxPdfViewer.PasswordForm />));
    await box();
    mockState.password = undefined;
    rerender(view(<RxPdfViewer.PasswordForm />, { documentSrc: "/b.pdf" }));
    await loaded();
    expect(viewer.passwordRequest).toBeUndefined();
  });
});

describe("downloading", () => {
  let saved: { name: string; blob: Blob }[];
  beforeEach(() => {
    saved = [];
    let blob: Blob;
    URL.createObjectURL = vi.fn((object: Blob) => {
      blob = object;
      return "blob:x";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      saved.push({ name: this.download, blob });
    });
  });

  it("saves the original file under its own name", async () => {
    render(view(<RxPdfViewer.DownloadButton />));
    expect(screen.getByTitle("Download")).toBeDisabled();
    await loaded();
    await userEvent.click(screen.getByTitle("Download"));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0].name).toBe("report.pdf");
    expect(saved[0].blob.type).toBe("application/pdf");
    expect(saved[0].blob.size).toBe(3);
  });

  it("prefers the name from the server, and the app's above all", async () => {
    mockState.metadata = { info: {}, contentDispositionFilename: "server.pdf" };
    const { rerender } = render(view(null));
    await loaded();
    await act(() => viewer.download());
    rerender(view(null, { fileName: "mine.pdf" }));
    await act(() => viewer.download());
    rerender(view(null, { fileName: "Annual report" }));
    await act(() => viewer.download());
    expect(saved.map(({ name }) => name)).toEqual(["server.pdf", "mine.pdf", "Annual report.pdf"]);
  });

  it("has a name for a picked file as well", async () => {
    render(view(null, { documentSrc: new ArrayBuffer(8) }));
    await loaded();
    await act(() => viewer.download());
    expect(saved[0].name).toBe("document.pdf");
  });

  it("reports a failure without closing the document", async () => {
    render(view(null));
    await loaded();
    mockState.dataFails = new Error("offline");
    await act(() => viewer.download());
    expect(onError).toHaveBeenCalledWith(mockState.dataFails, "download");
    expect(viewer.error).toBeUndefined();
  });

  it("answers Ctrl + S only when there is a download button", async () => {
    const { rerender } = render(view(null));
    await loaded();
    const press = () => fireEvent.keyDown(screen.getByLabelText("notes"), { key: "s", ctrlKey: true });
    act(() => screen.getByLabelText("notes").focus());
    expect(press()).toBe(true);
    rerender(view(<RxPdfViewer.DownloadButton />));
    expect(press()).toBe(false);
    await waitFor(() => expect(saved).toHaveLength(1));
  });
});

describe("printing", () => {
  const print = vi.fn();
  let sheets: string[];
  let css: string;
  beforeEach(() => {
    sheets = [];
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    HTMLCanvasElement.prototype.toBlob = function (done) {
      done(new Blob(["x"]));
    };
    const { get } = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "contentWindow")!;
    vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockImplementation(function (this: HTMLIFrameElement) {
      const frame = get!.call(this);
      // The frame has classes of its own, and jsdom's pictures cannot decode.
      if (frame) {
        frame.HTMLImageElement.prototype.decode = async () => {};
        frame.print = () => {
          sheets = [...frame.document.querySelectorAll("img")].map((image: HTMLImageElement) => image.src);
          css = frame.document.querySelector("style").textContent;
          print();
        };
      }
      return frame;
    });
  });
  const frames = () => document.querySelectorAll("iframe").length;

  it("prints every page, then cleans up", async () => {
    render(view(<RxPdfViewer.PrintButton />));
    await loaded();
    await userEvent.click(screen.getByTitle("Print"));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    expect(sheets).toHaveLength(3);
    expect(mockState.printed).toEqual([1, 2, 3]);
    expect(css).toContain("size: 600pt 800pt");
    await waitFor(() => expect(viewer.printProgress).toBeUndefined());

    const frame = document.querySelector("iframe")!.contentWindow!;
    act(() => void frame.dispatchEvent(new Event("afterprint")));
    expect(frames()).toBe(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
  });

  it("gives each page size its own paper", async () => {
    mockState.sizes = { 2: { width: 800, height: 600 } };
    render(view(null));
    await loaded();
    await act(() => viewer.print());
    expect(css).toContain("size: 600pt 800pt");
    expect(css).toContain("size: 800pt 600pt");
  });

  it("can be cancelled with the same button", async () => {
    mockState.renderPromise = new Promise(() => {});
    render(view(<RxPdfViewer.PrintButton />));
    await loaded();
    await userEvent.click(screen.getByTitle("Print"));
    const cancel = await screen.findByTitle("Cancel printing");
    expect(cancel).toHaveTextContent("0%");
    await userEvent.click(cancel);
    await waitFor(() => expect(screen.getByTitle("Print")).toBeEnabled());
    expect(print).not.toHaveBeenCalled();
    expect(frames()).toBe(0);
    expect(onError).not.toHaveBeenCalled();
  });

  it("stops when the viewer goes away", async () => {
    mockState.renderPromise = new Promise(() => {});
    const { unmount } = render(view(null));
    await loaded();
    act(() => void viewer.print());
    await waitFor(() => expect(frames()).toBe(1));
    unmount();
    expect(frames()).toBe(0);
  });

  it("reports a page that cannot be printed", async () => {
    render(view(null));
    await loaded();
    mockState.renderPromise = Promise.reject(new Error("bad page"));
    await act(() => viewer.print());
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "bad page" }), "print");
    expect(frames()).toBe(0);
    expect(viewer.printProgress).toBeUndefined();
  });

  it("answers Ctrl + P only when there is a print button", async () => {
    const { rerender } = render(view(null));
    await loaded();
    const press = () => fireEvent.keyDown(screen.getByLabelText("notes"), { key: "p", ctrlKey: true });
    act(() => screen.getByLabelText("notes").focus());
    expect(press()).toBe(true);
    rerender(view(<RxPdfViewer.PrintButton />));
    expect(press()).toBe(false);
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
  });
});

describe("document properties", () => {
  const value = (name: string) => screen.getByText(name, { selector: "dt" }).nextElementSibling?.textContent;

  it("lists what is known about the file", async () => {
    mockState.metadata = {
      info: { Title: "Report", Author: "Someone", CreationDate: "D:20240506", PDFFormatVersion: "1.7", IsLinearized: false },
      contentLength: 1_500_000,
    };
    render(view(<RxPdfViewer.DocumentProperties />));
    await screen.findByText("Report");
    expect(value("File name")).toBe("report.pdf");
    expect(value("File size")).toMatch(/^1[.,]43 MB$/);
    expect(value("Author")).toBe("Someone");
    expect(value("Created")).toMatch(/2024/);
    expect(value("Subject")).toBe("–");
    expect(value("PDF version")).toBe("1.7");
    expect(value("Pages")).toBe("3");
    expect(value("Page size")).toMatch(/^212 × 282 mm/);
  });

  it("finds the size of a file that the server did not give one for", async () => {
    render(view(<RxPdfViewer.DocumentProperties />));
    await waitFor(() => expect(value("File size")).toBe("2 KB"));
  });
});

it("leaves the keys to a dialog or menu inside the frame", async () => {
  render(view(<div role="dialog"><button>Inside</button></div>));
  await loaded();
  act(() => screen.getByText("Inside").focus());
  fireEvent.keyDown(screen.getByText("Inside"), { key: "ArrowRight" });
  expect(viewer.currentPage).toBe(1);
});
