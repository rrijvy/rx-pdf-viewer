import { describe, expect, it, vi } from "vitest";
import ControlHelper from "../helpers/controlHelpers";

const makeHelper = (totalPages = 10) => {
  const renderPage = vi.fn();
  const helper = new ControlHelper(renderPage);
  helper.TotalPages = totalPages;
  return { helper, renderPage };
};

describe("ControlHelper", () => {
  it("starts on page 1 at scale 1", () => {
    const { helper } = makeHelper();
    expect(helper.CurrentPageNumber).toBe(1);
    expect(helper.CurrentScaleValue).toBe(1);
    expect(helper.IsPageRendering).toBe(false);
  });

  describe("paging", () => {
    it("moves forward and asks for a render", () => {
      const { helper, renderPage } = makeHelper();
      helper.RenderNextPage();
      expect(helper.CurrentPageNumber).toBe(2);
      expect(renderPage).toHaveBeenCalledWith(2, 1);
    });

    it("moves back", () => {
      const { helper, renderPage } = makeHelper();
      helper.JumpToPage(5);
      renderPage.mockClear();
      helper.RenderPreviousPage();
      expect(helper.CurrentPageNumber).toBe(4);
      expect(renderPage).toHaveBeenCalledWith(4, 1);
    });

    it("stops at the last page", () => {
      const { helper, renderPage } = makeHelper(2);
      helper.RenderNextPage();
      renderPage.mockClear();
      helper.RenderNextPage();
      expect(helper.CurrentPageNumber).toBe(2);
      expect(renderPage).not.toHaveBeenCalled();
    });

    it("stops at the first page", () => {
      const { helper, renderPage } = makeHelper();
      helper.RenderPreviousPage();
      expect(helper.CurrentPageNumber).toBe(1);
      expect(renderPage).not.toHaveBeenCalled();
    });

    it("ignores a jump outside the document", () => {
      const { helper, renderPage } = makeHelper(10);
      helper.JumpToPage(0);
      helper.JumpToPage(11);
      helper.JumpToPage(-3);
      expect(helper.CurrentPageNumber).toBe(1);
      expect(renderPage).not.toHaveBeenCalled();
    });

    it("accepts a jump to the last page", () => {
      const { helper, renderPage } = makeHelper(10);
      helper.JumpToPage(10);
      expect(helper.CurrentPageNumber).toBe(10);
      expect(renderPage).toHaveBeenCalledWith(10, 1);
    });
  });

  describe("zoom", () => {
    it("steps in by 0.5", () => {
      const { helper, renderPage } = makeHelper();
      helper.ZoomIn();
      expect(helper.CurrentScaleValue).toBe(1.5);
      expect(renderPage).toHaveBeenCalledWith(1, 1.5);
    });

    it("steps out by 0.5", () => {
      const { helper } = makeHelper();
      helper.ZoomOut();
      expect(helper.CurrentScaleValue).toBe(0.5);
    });

    it("will not go below 0.5", () => {
      const { helper, renderPage } = makeHelper();
      helper.ZoomOut();
      renderPage.mockClear();
      helper.ZoomOut();
      expect(helper.CurrentScaleValue).toBe(0.5);
      expect(renderPage).not.toHaveBeenCalled();
    });

    it("stops stepping in once past 5", () => {
      const { helper } = makeHelper();
      for (let step = 0; step < 20; step++) helper.ZoomIn();
      expect(helper.CurrentScaleValue).toBeLessThanOrEqual(5.5);
      expect(helper.CanZoomIn).toBe(false);
    });

    it("sets an exact scale inside the range", () => {
      const { helper, renderPage } = makeHelper();
      helper.SetScale(2.25);
      expect(helper.CurrentScaleValue).toBe(2.25);
      expect(renderPage).toHaveBeenCalledWith(1, 2.25);
    });

    it("rejects a scale outside the range", () => {
      const { helper, renderPage } = makeHelper();
      helper.SetScale(0.1);
      helper.SetScale(99);
      expect(helper.CurrentScaleValue).toBe(1);
      expect(renderPage).not.toHaveBeenCalled();
    });

    it("resets back to 1", () => {
      const { helper } = makeHelper();
      helper.SetScale(3);
      helper.ResetScale();
      expect(helper.CurrentScaleValue).toBe(1);
    });

    it("keeps the current page when zooming", () => {
      const { helper, renderPage } = makeHelper();
      helper.JumpToPage(4);
      renderPage.mockClear();
      helper.ZoomIn();
      expect(renderPage).toHaveBeenCalledWith(4, 1.5);
      expect(helper.CurrentPageNumber).toBe(4);
    });
  });

  describe("while a page is rendering", () => {
    it("blocks every action", () => {
      const { helper, renderPage } = makeHelper();
      helper.IsPageRendering = true;

      helper.RenderNextPage();
      helper.RenderPreviousPage();
      helper.ZoomIn();
      helper.ZoomOut();
      helper.JumpToPage(3);
      helper.SetScale(2);

      expect(renderPage).not.toHaveBeenCalled();
      expect(helper.CurrentPageNumber).toBe(1);
      expect(helper.CurrentScaleValue).toBe(1);
    });

    it("reports nothing as possible", () => {
      const { helper } = makeHelper();
      helper.IsPageRendering = true;
      expect(helper.CanGoNext).toBe(false);
      expect(helper.CanGoPrevious).toBe(false);
      expect(helper.CanZoomIn).toBe(false);
      expect(helper.CanZoomOut).toBe(false);
    });
  });

  describe("capability flags", () => {
    it("knows it cannot go back from page 1", () => {
      const { helper } = makeHelper();
      expect(helper.CanGoPrevious).toBe(false);
      expect(helper.CanGoNext).toBe(true);
    });

    it("knows it cannot go on from the last page", () => {
      const { helper } = makeHelper(3);
      helper.JumpToPage(3);
      expect(helper.CanGoNext).toBe(false);
      expect(helper.CanGoPrevious).toBe(true);
    });

    it("knows it cannot zoom out at the minimum", () => {
      const { helper } = makeHelper();
      helper.SetScale(0.5);
      expect(helper.CanZoomOut).toBe(false);
    });
  });

  it("works without a render callback", () => {
    const helper = new ControlHelper();
    helper.TotalPages = 5;
    expect(() => helper.RenderNextPage()).not.toThrow();
    expect(helper.CurrentPageNumber).toBe(2);
  });
});
