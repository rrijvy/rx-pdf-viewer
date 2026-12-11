import { vi } from "vitest";

export type RenderCall = { pageNumber: number; scale: number };

export const mockState = {
  numPages: 3,

  failWith: undefined as Error | undefined,

  renderCalls: [] as RenderCall[],

  destroyed: 0,

  textLayers: 0,

  lastDocumentParameters: undefined as unknown,
};

export const resetPdfMock = (numPages = 3) => {
  mockState.numPages = numPages;
  mockState.failWith = undefined;
  mockState.renderCalls = [];
  mockState.destroyed = 0;
  mockState.textLayers = 0;
  mockState.lastDocumentParameters = undefined;
};

const createFakePage = (pageNumber: number) => ({
  pageNumber,
  getViewport: ({ scale }: { scale: number }) => ({
    width: 600 * scale,
    height: 800 * scale,
    scale,
    rotation: 0,
    rawDims: { pageWidth: 600, pageHeight: 800 },
  }),

  render: ({ viewport }: { canvas: HTMLCanvasElement; viewport: { scale: number } }) => {
    mockState.renderCalls.push({ pageNumber, scale: viewport.scale });
    return { promise: Promise.resolve(), cancel: vi.fn() };
  },
  getTextContent: async () => ({ items: [], styles: {} }),
});

const createFakeDocument = () => ({
  numPages: mockState.numPages,
  getPage: async (pageNumber: number) => createFakePage(pageNumber),
});

const createFakeLoadingTask = () => ({
  promise: mockState.failWith ? Promise.reject(mockState.failWith) : Promise.resolve(createFakeDocument()),
  destroy: async () => {
    mockState.destroyed += 1;
  },
  destroyed: false,
});

class FakeTextLayer {
  constructor(_options: { textContentSource: unknown; container: HTMLElement; viewport: unknown }) {
    mockState.textLayers += 1;
  }
  async render() {}
  cancel() {}
  update() {}
  get textDivs() {
    return [] as HTMLElement[];
  }
}

export const pdfjsMock = {
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: (parameters: unknown) => {
    mockState.lastDocumentParameters = parameters;
    return createFakeLoadingTask();
  },
  TextLayer: FakeTextLayer,
  setLayerDimensions: (div: HTMLElement, viewport: { scale: number }) => {
    div.style.width = `${600 * viewport.scale}px`;
    div.style.height = `${800 * viewport.scale}px`;
  },
};

export default pdfjsMock;
