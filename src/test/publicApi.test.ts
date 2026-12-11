import { describe, expect, it } from "vitest";
import * as library from "../index";

describe("public API", () => {
  const slotApi = ["RxPdfViewer", "useRxPdf"];

  const slots = [
    "Page",
    "Thumbnails",
    "Toolbar",
    "PageControls",
    "PreviousPageButton",
    "NextPageButton",
    "PageInput",
    "PageCount",
    "ZoomControls",
    "ZoomInButton",
    "ZoomOutButton",
    "ZoomLevel",
  ];

  const viewers = ["PdfViewerScroll"];

  it.each([...slotApi, ...slots, ...viewers])("exports %s", (name) => {
    expect(library).toHaveProperty(name);
    expect(library[name as keyof typeof library]).toBeDefined();
  });

  it.each(slots)("hangs %s off RxPdfViewer as well", (name) => {
    expect(library.RxPdfViewer).toHaveProperty(name);
  });

  it("exports the ControlHelper engine", () => {
    expect(library).toHaveProperty("ControlHelper");
    expect(typeof library.ControlHelper).toBe("function");
  });

  it("does not leak a default export", () => {
    expect(library).not.toHaveProperty("default");
  });

  it.each(["PdfViewer", "PdfControl", "PdfPageViewer", "useRxPdfViewer"])(
    "no longer exports the 1.x name %s",
    (name) => {
      expect(library).not.toHaveProperty(name);
    }
  );
});
