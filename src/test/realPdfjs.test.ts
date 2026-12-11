import { describe, expect, it } from "vitest";
import { makePdf } from "./fixtures/makePdf";
import { toDocumentParameters } from "../helpers/documentSource";

const loadRealPdfjs = async () => await import("pdfjs-dist/legacy/build/pdf.mjs");

const loadOptions = { isEvalSupported: false, useWorkerFetch: false, verbosity: 0 };

const openDocument = async (data: Uint8Array) => {
  const pdfjs = await loadRealPdfjs();
  const task = pdfjs.getDocument({ data, ...loadOptions });
  return { pdfjs, task, document: await task.promise };
};

describe("real pdf.js 6", () => {
  it("runs outside jsdom, as vitest.config.ts arranges", () => {
    expect(typeof window).toBe("undefined");
  });

  it("exports the API this library calls", async () => {
    const pdfjs = await loadRealPdfjs();

    expect(typeof pdfjs.getDocument).toBe("function");
    expect(typeof pdfjs.setLayerDimensions).toBe("function");
    expect(typeof pdfjs.TextLayer).toBe("function");
    expect(pdfjs.GlobalWorkerOptions).toBeDefined();
  });

  it("no longer exports renderTextLayer, which 1.x relied on", async () => {
    const pdfjs = (await loadRealPdfjs()) as unknown as Record<string, unknown>;

    expect(pdfjs.renderTextLayer).toBeUndefined();
  });

  it("is the version this package depends on", async () => {
    const pdfjs = await loadRealPdfjs();

    expect(pdfjs.version).toBe("6.5.438");
  });

  describe("loading a document", () => {
    it("accepts what toDocumentParameters builds for a buffer", async () => {
      const bytes = makePdf(["Only page"]);
      const pdfjs = await loadRealPdfjs();

      const parameters = toDocumentParameters(bytes.buffer as ArrayBuffer);
      const task = pdfjs.getDocument({ ...parameters, ...loadOptions });
      const document = await task.promise;

      expect(document.numPages).toBe(1);
      await task.destroy();
    });

    it("reports the page count", async () => {
      const { task, document } = await openDocument(makePdf(["one", "two", "three"]));

      expect(document.numPages).toBe(3);

      await task.destroy();
    });

    it("rejects a file that is not a PDF", async () => {
      const pdfjs = await loadRealPdfjs();
      const task = pdfjs.getDocument({
        data: new TextEncoder().encode("not a pdf at all"),
        ...loadOptions,
      });

      await expect(task.promise).rejects.toThrow();
    });
  });

  describe("the viewport the library reads", () => {
    it("gives width, height and rawDims at scale 1", async () => {
      const { task, document } = await openDocument(makePdf());
      const page = await document.getPage(1);

      const viewport = page.getViewport({ scale: 1 });

      expect(viewport.width).toBe(200);
      expect(viewport.height).toBe(100);

      expect(viewport.rawDims).toMatchObject({ pageWidth: 200, pageHeight: 100 });

      await task.destroy();
    });

    it("scales both dimensions", async () => {
      const { task, document } = await openDocument(makePdf());
      const page = await document.getPage(1);

      const viewport = page.getViewport({ scale: 1.5 });

      expect(viewport.width).toBe(300);
      expect(viewport.height).toBe(150);

      await task.destroy();
    });
  });

  describe("text extraction", () => {
    it("returns the page's text, which feeds the text layer", async () => {
      const { task, document } = await openDocument(makePdf(["Hello rx-pdf-viewer"]));
      const page = await document.getPage(1);

      const textContent = await page.getTextContent();
      const text = textContent.items.map((item) => ("str" in item ? item.str : "")).join("");

      expect(text).toContain("Hello rx-pdf-viewer");

      await task.destroy();
    });

    it("keeps pages separate", async () => {
      const { task, document } = await openDocument(makePdf(["first page", "second page"]));

      const readPage = async (pageNumber: number) => {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        return content.items.map((item) => ("str" in item ? item.str : "")).join("");
      };

      expect(await readPage(1)).toContain("first page");
      expect(await readPage(2)).toContain("second page");

      await task.destroy();
    });
  });

  describe("setLayerDimensions", () => {
    it("sizes a div from a real viewport", async () => {
      const { pdfjs, task, document } = await openDocument(makePdf());
      const page = await document.getPage(1);
      const viewport = page.getViewport({ scale: 2 });

      const div = { style: {} as Record<string, string>, setAttribute: () => {} };
      pdfjs.setLayerDimensions(div as unknown as HTMLDivElement, viewport);

      expect(div.style.width).toContain("200px");
      expect(div.style.height).toContain("100px");

      expect(div.style.width).toContain("--total-scale-factor");

      await task.destroy();
    });
  });

  it("destroys the loading task without throwing", async () => {
    const { task } = await openDocument(makePdf());

    await expect(task.destroy()).resolves.toBeUndefined();
    expect(task.destroyed).toBe(true);
  });
});
