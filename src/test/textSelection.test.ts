import { afterEach, describe, expect, it } from "vitest";
import { steadySelection } from "../helpers/textSelection";

const makeLayer = (...lines: string[]) => {
  const layer = document.createElement("div");
  layer.className = "rx-pdf-text-layer";
  for (const line of lines) {
    const span = document.createElement("span");
    span.textContent = line;
    layer.append(span);
  }
  document.body.append(layer);
  const stop = steadySelection(layer);
  stops.push(stop);
  return { layer, stop, end: layer.querySelector(".rx-pdf-text-end") as HTMLElement };
};
const stops: (() => void)[] = [];

const select = (from: Element, fromOffset: number, to: Element, toOffset: number) => {
  document.getSelection()!.setBaseAndExtent(from.firstChild!, fromOffset, to.firstChild!, toOffset);
  document.dispatchEvent(new Event("selectionchange"));
};
const isSelecting = (layer: Element) => layer.classList.contains("rx-pdf-selecting");

describe("steady text selection", () => {
  afterEach(() => {
    stops.splice(0).forEach((stop) => stop());
    document.getSelection()!.removeAllRanges();
    document.body.replaceChildren();
  });

  it("covers the gaps between lines while text is being selected", () => {
    const { layer, end } = makeLayer("one", "two", "three");
    expect(layer.lastChild).toBe(end);
    expect(isSelecting(layer)).toBe(false);

    layer.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(isSelecting(layer)).toBe(true);
    document.dispatchEvent(new Event("pointerup"));
    expect(isSelecting(layer)).toBe(false);
  });

  it("puts the cover right after the end of the selection, and back afterwards", () => {
    const { layer, end } = makeLayer("one", "two", "three");
    document.dispatchEvent(new Event("pointerdown"));
    select(layer.children[0], 0, layer.children[1], 2);
    expect(layer.children[1].nextSibling).toBe(end);

    document.dispatchEvent(new Event("pointerup"));
    expect(layer.lastChild).toBe(end);
    expect(document.getSelection()!.toString()).toBe("onetw");
  });

  it("puts the cover before the start when selecting upwards", () => {
    const { layer, end } = makeLayer("one", "two", "three");
    document.dispatchEvent(new Event("pointerdown"));
    select(layer.children[2], 3, layer.children[2], 1);
    select(layer.children[2], 3, layer.children[1], 1);
    expect(end.nextSibling?.textContent).toBe("two");
  });

  it("only involves the pages the selection touches", () => {
    const first = makeLayer("one");
    const second = makeLayer("two");
    const third = makeLayer("three");
    document.dispatchEvent(new Event("pointerdown"));
    select(first.layer.children[0], 0, second.layer.children[0], 2);

    expect([first, second, third].map(({ layer }) => isSelecting(layer))).toEqual([true, true, false]);
  });

  it("cleans up after a page is removed", () => {
    const { layer, stop } = makeLayer("one");
    stop();
    expect(layer.querySelector(".rx-pdf-text-end")).toBeNull();
    layer.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(isSelecting(layer)).toBe(false);
  });

  it("ignores a selection outside the viewer", () => {
    const { layer } = makeLayer("one");
    const other = document.createElement("p");
    other.textContent = "elsewhere";
    document.body.append(other);
    select(other, 0, other, 4);
    expect(isSelecting(layer)).toBe(false);
  });
});
