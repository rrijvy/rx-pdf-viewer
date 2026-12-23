import { describe, expect, it, vi } from "vitest";
import ControlHelper from "./helpers/controlHelpers";

describe("ControlHelper", () => {
  describe("constructor", () => {
    it("initializes at page 1 of 1, scale 1, and not rendering", () => {
      const helper = new ControlHelper();
      expect(helper.CurrentPageNumber).toBe(1);
      expect(helper.TotalPages).toBe(1);
      expect(helper.CurrentScaleValue).toBe(1);
      expect(helper.IsPageRendering).toBe(false);
    });
  });

  describe("RenderNextPage", () => {
    it("advances the page and invokes the callback with the new page and current scale", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 3;

      helper.RenderNextPage();

      expect(helper.CurrentPageNumber).toBe(2);
      expect(cb).toHaveBeenCalledWith(2, 1);
    });

    it("does not advance past the last page", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 1;

      helper.RenderNextPage();

      expect(helper.CurrentPageNumber).toBe(1);
      expect(cb).not.toHaveBeenCalled();
    });

    it("does nothing while a page is already rendering", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 3;
      helper.IsPageRendering = true;

      helper.RenderNextPage();

      expect(helper.CurrentPageNumber).toBe(1);
      expect(cb).not.toHaveBeenCalled();
    });

    it("does not throw when no callback was provided", () => {
      const helper = new ControlHelper();
      helper.TotalPages = 2;

      expect(() => helper.RenderNextPage()).not.toThrow();
      expect(helper.CurrentPageNumber).toBe(2);
    });
  });

  describe("RenderPreviousPage", () => {
    it("goes back a page and invokes the callback with the new page and current scale", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 3;
      helper.CurrentPageNumber = 2;

      helper.RenderPreviousPage();

      expect(helper.CurrentPageNumber).toBe(1);
      expect(cb).toHaveBeenCalledWith(1, 1);
    });

    it("does not go below page 1", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);

      helper.RenderPreviousPage();

      expect(helper.CurrentPageNumber).toBe(1);
      expect(cb).not.toHaveBeenCalled();
    });

    it("does nothing while a page is already rendering", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 3;
      helper.CurrentPageNumber = 2;
      helper.IsPageRendering = true;

      helper.RenderPreviousPage();

      expect(helper.CurrentPageNumber).toBe(2);
      expect(cb).not.toHaveBeenCalled();
    });
  });

  describe("ZoomIn", () => {
    it("increases scale by 0.5 and invokes the callback with the current page", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);

      helper.ZoomIn();

      expect(helper.CurrentScaleValue).toBe(1.5);
      expect(cb).toHaveBeenCalledWith(1, 1.5);
    });

    it("allows one final step past 5 before blocking further zoom-in", () => {
      // Guard is `<= 5`, so stepping from exactly 5 still lets one more +0.5
      // through (landing on 5.5) before the next call is blocked. Pinning
      // this down as-is, not "fixing" it — not a reported bug.
      const helper = new ControlHelper();
      helper.CurrentScaleValue = 5;

      helper.ZoomIn();
      expect(helper.CurrentScaleValue).toBe(5.5);

      helper.ZoomIn();
      expect(helper.CurrentScaleValue).toBe(5.5);
    });

    it("does nothing while a page is already rendering", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.IsPageRendering = true;

      helper.ZoomIn();

      expect(helper.CurrentScaleValue).toBe(1);
      expect(cb).not.toHaveBeenCalled();
    });
  });

  describe("ZoomOut", () => {
    it("decreases scale by 0.5 and invokes the callback with the current page", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.CurrentScaleValue = 2;

      helper.ZoomOut();

      expect(helper.CurrentScaleValue).toBe(1.5);
      expect(cb).toHaveBeenCalledWith(1, 1.5);
    });

    it("stops decreasing at the 0.5 floor", () => {
      const helper = new ControlHelper();
      helper.CurrentScaleValue = 1;

      helper.ZoomOut();
      expect(helper.CurrentScaleValue).toBe(0.5);

      helper.ZoomOut();
      expect(helper.CurrentScaleValue).toBe(0.5);
    });

    it("does nothing while a page is already rendering", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.CurrentScaleValue = 2;
      helper.IsPageRendering = true;

      helper.ZoomOut();

      expect(helper.CurrentScaleValue).toBe(2);
      expect(cb).not.toHaveBeenCalled();
    });
  });

  describe("Reset", () => {
    it("restores page 1 of 1, scale 1, and not rendering, without discarding the instance", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 5;
      helper.CurrentPageNumber = 4;
      helper.CurrentScaleValue = 2.5;
      helper.IsPageRendering = true;

      helper.Reset();

      expect(helper.TotalPages).toBe(1);
      expect(helper.CurrentPageNumber).toBe(1);
      expect(helper.CurrentScaleValue).toBe(1);
      expect(helper.IsPageRendering).toBe(false);
    });

    it("keeps the same callback wired up after resetting", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 3;
      helper.Reset();
      helper.TotalPages = 3;

      helper.RenderNextPage();

      expect(cb).toHaveBeenCalledWith(2, 1);
    });
  });

  describe("JumpToPage", () => {
    it("jumps to a valid page and invokes the callback with the current scale", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 5;

      helper.JumpToPage(4);

      expect(helper.CurrentPageNumber).toBe(4);
      expect(cb).toHaveBeenCalledWith(4, 1);
    });

    it("ignores page numbers outside the valid range", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 5;

      helper.JumpToPage(0);
      helper.JumpToPage(6);

      expect(helper.CurrentPageNumber).toBe(1);
      expect(cb).not.toHaveBeenCalled();
    });

    it("does nothing while a page is already rendering", () => {
      const cb = vi.fn();
      const helper = new ControlHelper(cb);
      helper.TotalPages = 5;
      helper.IsPageRendering = true;

      helper.JumpToPage(3);

      expect(helper.CurrentPageNumber).toBe(1);
      expect(cb).not.toHaveBeenCalled();
    });
  });
});
