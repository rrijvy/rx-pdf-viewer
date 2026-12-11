import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";

const hasDom = typeof window !== "undefined";

if (hasDom) {
  const canvasContextStub = {
    canvas: null,
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(4) })),
    putImageData: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn(),
    transform: vi.fn(),
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    measureText: vi.fn(() => ({ width: 0 })),
  };

  HTMLCanvasElement.prototype.getContext = vi.fn(
    () => canvasContextStub
  ) as unknown as HTMLCanvasElement["getContext"];

  if (!("ResizeObserver" in globalThis)) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
}

afterEach(async () => {
  if (hasDom) {
    const { cleanup } = await import("@testing-library/react");
    cleanup();
  }
  vi.clearAllMocks();
});
