import { vi } from "vitest";

/**
 * A stand-in for pdf.js. The real library needs a web worker and a real
 * canvas, neither of which exists under jsdom, so every test runs against
 * this instead and asserts on what the library asked it to do.
 */

export type RenderCall = { pageNumber: number; scale: number };

export const mockState = {
  numPages: 3,
  /** Set this to make getDocument reject. */
  failWith: undefined as Error | undefined,
  /** Every page.render() the library performed, in order. */
  renderCalls: [] as RenderCall[],
  destroyed: 0,
};

export const resetPdfMock = (numPages = 3) => {
  mockState.numPages = numPages;
  mockState.failWith = undefined;
  mockState.renderCalls = [];
  mockState.destroyed = 0;
};

const createFakePage = (pageNumber: number) => ({
  pageNumber,
  getViewport: ({ scale }: { scale: number }) => ({
    width: 600 * scale,
    height: 800 * scale,
    scale,
  }),
  render: ({ viewport }: { viewport: { scale: number } }) => {
    mockState.renderCalls.push({ pageNumber, scale: viewport.scale });
    return { promise: Promise.resolve(), cancel: vi.fn() };
  },
  getTextContent: async () => ({ items: [], styles: {} }),
});

const createFakeDocument = () => ({
  numPages: mockState.numPages,
  destroy: () => {
    mockState.destroyed += 1;
  },
  getPage: async (pageNumber: number) => createFakePage(pageNumber),
});

export const pdfjsMock = {
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: () => ({
    promise: mockState.failWith ? Promise.reject(mockState.failWith) : Promise.resolve(createFakeDocument()),
  }),
  renderTextLayer: () => ({ promise: Promise.resolve() }),
};

export default pdfjsMock;
