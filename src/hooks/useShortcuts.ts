import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { wheelZoomFactor } from "../helpers/limits";
import useInternals from "./useInternals";
import useRxPdf from "./useRxPdf";

const LINE = 40;

const TEXT_FIELDS =
  'input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="file"]), ' +
  'textarea, select, [contenteditable]:not([contenteditable="false"])';
const LAYERS = 'dialog, [role="dialog"], [role="menu"], [popover]';
const PRESSABLE = 'button, a[href], input, summary, [role="button"]';

/** The keys of Chrome's PDF viewer. They act while the frame, or anything in it, was used last. */
const useShortcuts = (frameRef: RefObject<HTMLElement | null>, enabled: boolean) => {
  const viewer = useRxPdf();
  const { zoomBy, scrollAreaRef, hasControl } = useInternals();

  // Focus alone is not enough: a focused button that becomes disabled drops it to the page's body.
  const activeRef = useRef(false);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!activeRef.current || event.defaultPrevented || event.isComposing || event.altKey) return;
    const target = event.composedPath()[0];
    const element = target instanceof Element ? target : undefined;
    const withCtrl = event.ctrlKey || event.metaKey;
    // A dialog or menu over the viewer has its own keys. The whole viewer may also be in a dialog.
    const layer = element?.closest(LAYERS);
    if (layer && layer !== frameRef.current && frameRef.current?.contains(layer)) return;
    // Never something to type, so these also work from a field, such as the search box itself.
    if (withCtrl && !event.shiftKey && pressAnywhere(event)) {
      event.preventDefault();
      return;
    }
    if (element?.closest(TEXT_FIELDS)) return;
    if (withCtrl ? pressWithCtrl(event.key) : pressAlone(event, element)) event.preventDefault();
  };

  /** Each needs its control on the page, so that no key does what the app does not offer. */
  const pressAnywhere = ({ key, repeat }: KeyboardEvent): boolean => {
    switch (key.toLowerCase()) {
      case "f":
        if (!hasControl("search")) return false;
        viewer.openSearch();
        return true;
      case "s":
        if (!viewer.pdf || !hasControl("download")) return false;
        if (!repeat) void viewer.download();
        return true;
      case "p":
        if (!viewer.pdf || !hasControl("print")) return false;
        if (!repeat) void viewer.print();
        return true;
      default:
        return false;
    }
  };

  const pressWithCtrl = (key: string): boolean => {
    switch (key) {
      case "+":
      case "=":
        viewer.zoomIn();
        return true;
      case "-":
      case "_":
        viewer.zoomOut();
        return true;
      case "0":
        viewer.resetScale();
        return true;
      case "\\":
        viewer.setFit(viewer.fit === "page" ? "width" : "page");
        return true;
      case "[":
        viewer.rotateLeft();
        return true;
      case "]":
        viewer.rotateRight();
        return true;
      default:
        return false;
    }
  };

  const pressAlone = ({ key, shiftKey, repeat }: KeyboardEvent, element?: Element): boolean => {
    const area = scrollAreaRef.current;
    // The browser scrolls the focused area itself, and does it more smoothly.
    const scrollsItself = !area || (!!element && area.contains(element));
    const scroll = (left: number, top: number) => {
      if (!area || scrollsItself) return false;
      area.scrollLeft += left;
      area.scrollTop += top;
      return true;
    };
    const screen = (area?.clientHeight ?? 0) * 0.9;

    if (key === " ") return !element?.closest(PRESSABLE) && scroll(0, shiftKey ? -screen : screen);
    if (shiftKey) return false;

    switch (key) {
      case "ArrowLeft":
      case "ArrowRight": {
        const forward = key === "ArrowRight";
        if (area && area.scrollWidth > area.clientWidth + 1) return scroll(forward ? LINE : -LINE, 0);
        if (forward) viewer.nextPage();
        else viewer.previousPage();
        return true;
      }
      case "ArrowUp":
        return scroll(0, -LINE);
      case "ArrowDown":
        return scroll(0, LINE);
      case "PageUp":
        return scroll(0, -screen);
      case "PageDown":
        return scroll(0, screen);
      case "Home":
        viewer.goToPage(1);
        return true;
      case "End":
        viewer.goToPage(viewer.totalPages);
        return true;
      case "Escape":
        if (!viewer.search.isOpen) return false;
        viewer.closeSearch();
        return true;
      case "f":
      case "F":
        if (!viewer.canFullScreen) return false;
        if (!repeat) viewer.toggleFullScreen();
        return true;
      default:
        return false;
    }
  };

  const onKeyDownRef = useRef(onKeyDown);
  useEffect(() => {
    onKeyDownRef.current = onKeyDown;
  });

  useEffect(() => {
    if (!enabled) return;
    const frame = frameRef.current;
    const deactivate = () => (activeRef.current = false);
    const handleKeyDown = (event: KeyboardEvent) => onKeyDownRef.current(event);
    const handleWheel = (event: WheelEvent) => {
      // `Pages` has already dealt with a wheel turned over it.
      if (event.defaultPrevented || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      zoomBy(wheelZoomFactor(event.deltaY));
    };

    // On the way down, so before the frame's own handlers set it again.
    window.addEventListener("focusin", deactivate, true);
    window.addEventListener("pointerdown", deactivate, true);
    window.addEventListener("keydown", handleKeyDown);
    frame?.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.removeEventListener("focusin", deactivate, true);
      window.removeEventListener("pointerdown", deactivate, true);
      window.removeEventListener("keydown", handleKeyDown);
      frame?.removeEventListener("wheel", handleWheel);
    };
  }, [enabled, frameRef, zoomBy]);

  // React handlers, because they also hear slots that `container` moved out of the frame.
  const activate = () => {
    activeRef.current = true;
  };
  return { onFocus: activate, onPointerDown: activate };
};

export default useShortcuts;
