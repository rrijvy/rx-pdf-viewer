import { describe, expect, it } from "vitest";
import * as library from "../index";

describe("public API", () => {
  const slotApi = ["RxPdfViewer", "useRxPdf"];

  const slots = [
    "Page",
    "Pages",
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
    "FitButton",
    "ZoomInput",
    "RotateButton",
    "FullScreenButton",
    "Frame",
    "SearchBar",
    "SearchButton",
    "SearchInput",
    "MatchCount",
    "PreviousMatchButton",
    "NextMatchButton",
    "MatchCaseButton",
    "WholeWordButton",
    "HighlightAllButton",
    "CloseSearchButton",
    "DownloadButton",
    "PrintButton",
    "PasswordForm",
    "Outline",
    "DocumentProperties",
  ];

  it.each([...slotApi, ...slots])("exports %s", (name) => {
    expect(library).toHaveProperty(name);
    expect(library[name as keyof typeof library]).toBeDefined();
  });

  it.each(slots)("hangs %s off RxPdfViewer as well", (name) => {
    expect(library.RxPdfViewer).toHaveProperty(name);
  });

  it("does not leak a default export", () => {
    expect(library).not.toHaveProperty("default");
  });

  it.each(["PdfViewer", "PdfControl", "PdfPageViewer", "useRxPdfViewer", "PdfViewerScroll", "ControlHelper"])(
    "no longer exports %s",
    (name) => {
      expect(library).not.toHaveProperty(name);
    }
  );
});
