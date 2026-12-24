import type { PDFDocumentProxy } from "pdfjs-dist";
import type { PageSize } from "./layout";

const US_LETTER: PageSize = { width: 612, height: 792 };
const BATCH = 50;

const readSize = async (pdf: PDFDocumentProxy, pageNumber: number): Promise<PageSize | undefined> => {
  try {
    const { width, height } = (await pdf.getPage(pageNumber)).getViewport({ scale: 1 });
    return { width, height };
  } catch {
    return undefined;
  }
};

/** Starts by assuming that every page is as large as the first one, so a long document opens at once. */
export const guessPageSizes = async (pdf: PDFDocumentProxy): Promise<PageSize[]> =>
  new Array(pdf.numPages).fill((await readSize(pdf, 1)) ?? US_LETTER);

/** Reads the real sizes and reports only when they differ from what is known so far. */
export const refinePageSizes = async (
  pdf: PDFDocumentProxy,
  guessed: PageSize[],
  isCancelled: () => boolean,
  onChange: (sizes: PageSize[]) => void
) => {
  let sizes = guessed;
  for (let start = 1; start < pdf.numPages; start += BATCH) {
    const numbers = Array.from({ length: Math.min(BATCH, pdf.numPages - start) }, (_, index) => start + index + 1);
    const found = await Promise.all(numbers.map((pageNumber) => readSize(pdf, pageNumber)));
    if (isCancelled()) return;

    const next = [...sizes];
    let changed = false;
    found.forEach((size, index) => {
      const at = start + index;
      if (!size || (size.width === next[at].width && size.height === next[at].height)) return;
      next[at] = size;
      changed = true;
    });
    if (changed) onChange((sizes = next));
  }
};
