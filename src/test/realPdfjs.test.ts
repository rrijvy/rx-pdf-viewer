import { describe, expect, it } from "vitest";
import { makePdf } from "./fixtures/makePdf";
import { resolveDestination } from "../helpers/destination";
import { toDocumentParameters } from "../helpers/documentSource";
import { findMatches, readPageText } from "../helpers/searchText";
import type { TextPiece } from "../helpers/searchText";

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

  it("reports text in the shape that search needs", async () => {
    const { task, document } = await openDocument(makePdf(["The cat", "Another (cat)"]));
    const page = await document.getPage(2);
    const { items } = await page.getTextContent();
    const text = readPageText(items.filter((item) => "str" in item) as TextPiece[]);

    expect(findMatches(text, "(CAT)", { matchCase: false, wholeWord: false })).toEqual([
      { start: { piece: 0, offset: 8 }, end: { piece: 0, offset: 13 } },
    ]);
    const { transform, width } = text.pieces[0];
    expect(transform?.slice(4)).toEqual([10, 40]);
    expect(width).toBeGreaterThan(0);
    expect(page.getViewport({ scale: 1 }).convertToViewportPoint(10, 40)).toEqual([10, 60]);
    await task.destroy();
  });

  it("reports links in the shape that the link layer needs", async () => {
    const { task, document } = await openDocument(
      makePdf(["Hello link", "two"], {
        annotations:
          "<< /Type /Annot /Subtype /Link /Rect [10 38 60 52] /A << /S /URI /URI (https://example.com/) >> >> " +
          "<< /Type /Annot /Subtype /Link /Rect [0 0 9 9] /Dest [6 0 R /XYZ 0 75 0] >> " +
          "<< /Type /Annot /Subtype /Link /Rect [0 0 9 9] /A << /S /Named /N /LastPage >> >> " +
          "<< /Type /Annot /Subtype /Link /Rect [0 0 9 9] /A << /S /URI /URI (javascript:alert\\(1\\)) >> >>",
      })
    );
    const [web, inside, named, unsafe] = await (await document.getPage(1)).getAnnotations();

    expect(web).toMatchObject({ subtype: "Link", url: "https://example.com/", rect: [10, 38, 60, 52] });
    expect(web.overlaidText).toContain("Hello");
    expect(named.action).toBe("LastPage");
    expect(unsafe.url).toBeUndefined();
    expect(await resolveDestination(document, inside.dest, 0)).toEqual({ pageNumber: 2, at: { x: 0, y: 0.25 } });
    expect(await resolveDestination(document, inside.dest, 90)).toEqual({ pageNumber: 2, at: { x: 0.75, y: 0 } });
    await task.destroy();
  });

  it("reports the outline and named places", async () => {
    const { task, document } = await openDocument(
      makePdf(["one", "two"], {
        catalog: "/Dests << /end [6 0 R /Fit] >> /Outlines 8 0 R",
        objects: [
          "<< /First 9 0 R /Last 9 0 R >>",
          "<< /Title (Closed) /Parent 8 0 R /Dest /end /Count -1 /First 10 0 R /Last 10 0 R >>",
          "<< /Title (Inner) /Parent 9 0 R /Dest [4 0 R /Fit] >>",
        ],
      })
    );
    const [closed] = await document.getOutline();
    expect(closed).toMatchObject({ title: "Closed", dest: "end", url: null, count: -1 });
    expect(await resolveDestination(document, closed.items[0].dest, 0)).toEqual({ pageNumber: 1 });
    expect(await resolveDestination(document, "end", 0)).toEqual({ pageNumber: 2 });
    expect(await resolveDestination(document, "nowhere", 0)).toBeUndefined();
    await task.destroy();
  });

  it("asks for a password until it is right", async () => {
    const pdfjs = await loadRealPdfjs();
    const task = pdfjs.getDocument({ data: makePdf(["secret"], { password: "open" }), ...loadOptions });
    const reasons: number[] = [];
    task.onPassword = (answer: (password: string) => void, reason: number) => {
      reasons.push(reason);
      answer(reasons.length === 1 ? "wrong" : "open");
    };
    const page = await (await task.promise).getPage(1);

    expect(reasons).toEqual([pdfjs.PasswordResponses.NEED_PASSWORD, pdfjs.PasswordResponses.INCORRECT_PASSWORD]);
    expect((await page.getTextContent()).items[0]).toMatchObject({ str: "secret" });
    await task.destroy();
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

    it("can load the same buffer twice", async () => {
      const buffer = makePdf(["Only page"]).buffer as ArrayBuffer;
      const pdfjs = await loadRealPdfjs();

      for (let attempt = 0; attempt < 2; attempt++) {
        const task = pdfjs.getDocument({ ...toDocumentParameters(buffer), ...loadOptions });
        expect((await task.promise).numPages).toBe(1);
        await task.destroy();
      }
      expect(buffer.byteLength).toBeGreaterThan(0);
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
