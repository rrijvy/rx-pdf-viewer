import { vi } from "vitest";

export type RenderCall = { pageNumber: number; scale: number };

export const mockState = {
  numPages: 3,

  failWith: undefined as Error | undefined,

  renderCalls: [] as RenderCall[],

  destroyed: 0,

  textLayers: 0,

  lastDocumentParameters: undefined as unknown,

  documentRequests: 0,

  userUnit: 1,

  renderPromise: Promise.resolve() as Promise<void>,

  cancelled: 0,

  /** Pages that differ from the usual 600 by 800. */
  sizes: {} as Record<number, { width: number; height: number }>,

  /** The lines of text on each page. */
  texts: {} as Record<number, string[]>,

  textFails: [] as number[],

  textReads: 0,

  /** Set to make the document ask for this password. */
  password: undefined as string | undefined,

  outline: null as unknown[] | null,

  annotations: {} as Record<number, Record<string, unknown>[]>,

  destinations: {} as Record<string, unknown[]>,

  metadata: { info: {} } as Record<string, unknown>,

  dataFails: undefined as Error | undefined,

  printed: [] as number[],
};

export const resetPdfMock = (numPages = 3) => {
  mockState.numPages = numPages;
  mockState.failWith = undefined;
  mockState.renderCalls = [];
  mockState.destroyed = 0;
  mockState.textLayers = 0;
  mockState.lastDocumentParameters = undefined;
  mockState.documentRequests = 0;
  mockState.userUnit = 1;
  mockState.renderPromise = Promise.resolve();
  mockState.cancelled = 0;
  mockState.sizes = {};
  mockState.texts = {};
  mockState.textFails = [];
  mockState.textReads = 0;
  mockState.password = undefined;
  mockState.outline = null;
  mockState.annotations = {};
  mockState.destinations = {};
  mockState.metadata = { info: {} };
  mockState.dataFails = undefined;
  mockState.printed = [];
};

const createFakePage = (pageNumber: number) => ({
  pageNumber,
  rotate: 0,
  view: [0, 0, 600, 800],
  cleanup: () => true,
  getViewport: ({ scale }: { scale: number }) => ({
    width: (mockState.sizes[pageNumber]?.width ?? 600) * scale,
    height: (mockState.sizes[pageNumber]?.height ?? 800) * scale,
    scale,
    rotation: 0,
    convertToViewportPoint: (x: number, y: number) => [
      x * scale,
      ((mockState.sizes[pageNumber]?.height ?? 800) - y) * scale,
    ],
    userUnit: mockState.userUnit,
    rawDims: { pageWidth: 600, pageHeight: 800 },
  }),

  getAnnotations: async () => mockState.annotations[pageNumber] ?? [],

  render: ({ viewport, intent }: { canvas: HTMLCanvasElement; viewport: { scale: number }; intent?: string }) => {
    if (intent === "print") {
      mockState.printed.push(pageNumber);
      return { promise: mockState.renderPromise, cancel: () => (mockState.cancelled += 1) };
    }
    mockState.renderCalls.push({ pageNumber, scale: viewport.scale });
    return { promise: mockState.renderPromise, cancel: () => (mockState.cancelled += 1) };
  },
  getTextContent: async () => {
    mockState.textReads += 1;
    if (mockState.textFails.includes(pageNumber)) throw new Error("broken text");
    const items = (mockState.texts[pageNumber] ?? []).map((str, index) => ({
      str,
      hasEOL: true,
      width: str.length * 6,
      height: 12,
      transform: [12, 0, 0, 12, 60, 700 - index * 18],
    }));
    return { items, styles: {} };
  },
});

const createFakeDocument = () => ({
  numPages: mockState.numPages,
  getPage: async (pageNumber: number) => createFakePage(pageNumber),
  getOutline: async () => mockState.outline,
  getDestination: async (name: string) => mockState.destinations[name] ?? null,
  getPageIndex: async ({ num }: { num: number }) => {
    if (num > mockState.numPages) throw new Error("no such page");
    return num - 1;
  },
  getMetadata: async () => mockState.metadata,
  getDownloadInfo: async () => ({ length: 2048 }),
  getData: async () => {
    if (mockState.dataFails) throw mockState.dataFails;
    return new Uint8Array([1, 2, 3]);
  },
});

type PasswordListener = (update: (answer: string | Error) => void, reason: number) => void;

const createFakeLoadingTask = () => {
  const task = {
    onPassword: undefined as PasswordListener | undefined,
    promise: undefined as unknown as Promise<ReturnType<typeof createFakeDocument>>,
    destroy: async () => {
      mockState.destroyed += 1;
    },
    destroyed: false,
  };
  const open = async () => {
    // The caller sets `onPassword` only after it has the task.
    await Promise.resolve();
    if (mockState.failWith) throw mockState.failWith;
    for (let reason = 1, answer: string | undefined; answer !== mockState.password; reason = 2) {
      answer = await new Promise<string>((resolve, reject) => {
        const failure = Object.assign(new Error("No password given"), { name: "PasswordException" });
        if (!task.onPassword) return reject(failure);
        task.onPassword((given) => (given instanceof Error ? reject(given) : resolve(given)), reason);
      });
    }
    return createFakeDocument();
  };
  task.promise = open();
  return task;
};

class FakeTextLayer {
  textDivs: HTMLElement[] = [];

  constructor(options: { textContentSource: unknown; container: HTMLElement; viewport: unknown }) {
    mockState.textLayers += 1;
    const { items } = options.textContentSource as { items: { str: string }[] };
    this.textDivs = items.map(({ str }) => {
      const span = document.createElement("span");
      span.textContent = str;
      options.container.append(span);
      return span;
    });
  }
  async render() {}
  cancel() {}
  update() {}
}

export const pdfjsMock = {
  GlobalWorkerOptions: { workerSrc: "" },
  PasswordResponses: { NEED_PASSWORD: 1, INCORRECT_PASSWORD: 2 },
  getPdfFilenameFromUrl: (url: string) => url.split("/").pop(),
  PDFDateString: { toDateObject: (text?: string) => (text ? new Date(2024, 4, 6, 12) : null) },
  getDocument: (parameters: unknown) => {
    mockState.lastDocumentParameters = parameters;
    mockState.documentRequests += 1;
    return createFakeLoadingTask();
  },
  TextLayer: FakeTextLayer,
  setLayerDimensions: (div: HTMLElement, viewport: { scale: number }) => {
    div.style.width = `${600 * viewport.scale}px`;
    div.style.height = `${800 * viewport.scale}px`;
  },
};

export default pdfjsMock;
