/**
 * Stops a selection from jumping when the pointer is in a gap between lines. An invisible element covers the
 * gaps while text is being selected, and in browsers that need it, that element sits right after the
 * selection's moving end. Follows TextLayerBuilder in pdfjs-dist@6.5.438's web/pdf_viewer.mjs, which cannot
 * be used on its own. Compare with upstream when upgrading pdfjs-dist.
 */
const LAYER = "rx-pdf-text-layer";
const SELECTING = "rx-pdf-selecting";

const covers = new Map<Element, HTMLElement>();
let listeners: AbortController | undefined;

const reset = (cover: HTMLElement, layer: Element) => {
  if (layer.lastChild !== cover) layer.append(cover);
  cover.removeAttribute("style");
  layer.classList.remove(SELECTING);
};
const resetAll = () => covers.forEach(reset);

// Firefox, and Chromium from version 148, keep the selection steady without moving the cover.
const needsMovingCover = () => {
  if (typeof CSS !== "undefined" && CSS.supports?.("-moz-user-select", "none")) return false;
  const version = /\bChrome\/(\d+)/.exec(navigator.userAgent)?.[1];
  return !version || Number(version) < 148;
};

const touchedLayers = (selection: Selection, pointerDown: boolean) => {
  const touched = new Set<Element>();
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i);
    if (range.collapsed && !pointerDown) continue;
    for (const layer of covers.keys()) if (range.intersectsNode(layer)) touched.add(layer);
  }
  return touched;
};

/** The last text element before `node`, for a selection that ends at the very start of `node`. */
const elementBefore = (node: Node | null): Node | null => {
  let current = node;
  do {
    while (current && !current.previousSibling) current = current.parentNode;
    current = current?.previousSibling ?? null;
  } while (current && !current.childNodes.length);
  return current;
};

const moveCover = (range: Range, startMoves: boolean) => {
  let edge: Node | null = startMoves ? range.startContainer : range.endContainer;
  if (edge.nodeType === Node.TEXT_NODE) edge = edge.parentNode;
  if (!startMoves && range.endOffset === 0) edge = elementBefore(edge);

  const layer = edge?.parentElement?.closest<HTMLElement>(`.${LAYER}`);
  const cover = layer && covers.get(layer);
  if (!edge || !cover || edge === cover) return;
  cover.style.width = layer.style.width;
  cover.style.height = layer.style.height;
  cover.style.userSelect = "text";
  const next = startMoves ? edge : edge.nextSibling;
  if (next !== cover) edge.parentNode?.insertBefore(cover, next);
};

const listen = () => {
  listeners = new AbortController();
  const { signal } = listeners;
  const moving = needsMovingCover();
  let pointerDown = false;
  let previous: Range | undefined;

  const release = () => {
    pointerDown = false;
    resetAll();
  };
  document.addEventListener("pointerdown", () => (pointerDown = true), { signal });
  document.addEventListener("pointerup", release, { signal });
  document.addEventListener("pointercancel", release, { signal });
  window.addEventListener("blur", release, { signal });
  document.addEventListener("keyup", () => !pointerDown && resetAll(), { signal });

  document.addEventListener(
    "selectionchange",
    () => {
      const selection = document.getSelection();
      const touched = selection ? touchedLayers(selection, pointerDown) : new Set<Element>();
      covers.forEach((cover, layer) => {
        if (touched.has(layer)) layer.classList.add(SELECTING);
        else reset(cover, layer);
      });
      if (!moving || !selection || !touched.size) return;

      const range = selection.getRangeAt(0);
      const startMoves =
        !!previous &&
        (range.compareBoundaryPoints(Range.END_TO_END, previous) === 0 ||
          range.compareBoundaryPoints(Range.START_TO_END, previous) === 0);
      moveCover(range, startMoves);
      previous = range.cloneRange();
    },
    { signal }
  );
};

/** Call once the text of `layer` is in place. Returns the clean-up. */
export const steadySelection = (layer: HTMLElement) => {
  const cover = document.createElement("div");
  cover.className = "rx-pdf-text-end";
  layer.append(cover);
  covers.set(layer, cover);
  if (!listeners) listen();

  const onMouseDown = () => layer.classList.add(SELECTING);
  layer.addEventListener("mousedown", onMouseDown);

  return () => {
    layer.removeEventListener("mousedown", onMouseDown);
    layer.classList.remove(SELECTING);
    cover.remove();
    covers.delete(layer);
    if (covers.size) return;
    listeners?.abort();
    listeners = undefined;
  };
};
