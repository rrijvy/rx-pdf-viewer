import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Destination } from "../types";

/** A place on a page, as fractions of the page as it is shown. */
export type PagePoint = { x: number; y: number };

const clamp = (fraction: number) => Math.min(Math.max(fraction, 0), 1);

const pageOf = async (pdf: PDFDocumentProxy, target: unknown) => {
  // A plain number counts from 0. Usually it is a reference to the page object instead.
  if (typeof target === "number") return target + 1;
  if (!target) return undefined;
  return (await pdf.getPageIndex(target as Parameters<PDFDocumentProxy["getPageIndex"]>[0])) + 1;
};

/** Where a link or a chapter leads. The zoom that some files ask for is ignored: the reader's own stays. */
export const resolveDestination = async (
  pdf: PDFDocumentProxy,
  destination: Destination,
  rotation: number
): Promise<{ pageNumber: number; at?: PagePoint } | undefined> => {
  const explicit = typeof destination === "string" ? await pdf.getDestination(destination) : destination;
  if (!Array.isArray(explicit)) return undefined;

  const [target, kind, ...numbers] = explicit;
  const pageNumber = await pageOf(pdf, target);
  if (pageNumber === undefined || !Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > pdf.numPages)
    return undefined;

  let left: number | null | undefined;
  let top: number | null | undefined;
  switch ((kind as { name?: string } | undefined)?.name) {
    case "XYZ":
      [left, top] = numbers;
      break;
    case "FitH":
    case "FitBH":
      [top] = numbers;
      break;
    case "FitV":
    case "FitBV":
      [left] = numbers;
      break;
    case "FitR":
      [left, , , top] = numbers;
      break;
  }
  if (typeof left !== "number" && typeof top !== "number") return { pageNumber };

  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1, rotation: (page.rotate + rotation) % 360 });
  const [x, y] = viewport.convertToViewportPoint(left ?? page.view[0], top ?? page.view[3]) as number[];
  return { pageNumber, at: { x: clamp(x / viewport.width), y: clamp(y / viewport.height) } };
};
