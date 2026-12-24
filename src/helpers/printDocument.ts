import type { PDFDocumentProxy } from "pdfjs-dist";
import { canvasPixelRatio } from "./limits";

// Dots per PDF point. 150 dots per inch is what pdf.js's own viewer prints with.
const PRINT_RATIO = 150 / 72;

type Options = { signal: AbortSignal; title: string; onProgress: (progress: number) => void };

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("A page could not be turned into a picture."))))
  );

/** The paper sizes, and how each page fills its sheet. */
const paperStyles = (sizes: string[]) => {
  const shared = "html, body { margin: 0; } img { display: block; width: 100%; height: 100%; object-fit: contain; }";
  if (sizes.length === 1) {
    // Percentages also fit browsers that ignore the size and print on the paper they have.
    return (
      `@page { size: ${sizes[0]}; margin: 0; } html, body { height: 100%; } ` +
      `div { height: 100%; overflow: hidden; } div + div { break-before: page; } ${shared}`
    );
  }
  const each = sizes.map((size, index) => {
    const [width, height] = size.split(" ");
    return `@page p${index} { size: ${size}; margin: 0; } .p${index} { page: p${index}; width: ${width}; height: ${height}; }`;
  });
  return `${each.join(" ")} div { overflow: hidden; } div + div { break-before: page; } ${shared}`;
};

/**
 * Draws every page into a hidden document and opens the browser's print window for it. Printing the app's own
 * page instead would only print what is on screen, with the app around it. Returns the clean-up.
 */
export const printDocument = async (pdf: PDFDocumentProxy, options: Options): Promise<() => void> => {
  const { signal, title, onProgress } = options;
  if (signal.aborted) throw signal.reason;
  const addresses: string[] = [];

  const frame = document.createElement("iframe");
  // Not `display: none`, which some browsers do not print.
  frame.style.cssText = "position: fixed; right: 0; bottom: 0; width: 0; height: 0; border: 0; visibility: hidden;";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.srcdoc = "<!DOCTYPE html>";

  const cleanUp = () => {
    frame.remove();
    addresses.splice(0).forEach((address) => URL.revokeObjectURL(address));
  };
  signal.addEventListener("abort", cleanUp);

  const stopped = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });
  // Every step waits for either, so that cancelling never has to wait for a slow page.
  const orStop = <T>(step: Promise<T>) => Promise.race([step, stopped]);
  stopped.catch(() => {});

  try {
    const ready = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
    document.body.append(frame);
    await orStop(ready);
    const printer = frame.contentWindow as Window;
    const sheet = printer.document;
    sheet.title = title;

    const sizes: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await orStop(pdf.getPage(pageNumber));
      const paper = page.getViewport({ scale: 1 });
      const ratio = canvasPixelRatio(paper.width, paper.height, PRINT_RATIO);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(Math.floor(paper.width * ratio), 1);
      canvas.height = Math.max(Math.floor(paper.height * ratio), 1);

      const task = page.render({ canvas, viewport: page.getViewport({ scale: ratio }), intent: "print" });
      const cancel = () => task.cancel();
      signal.addEventListener("abort", cancel);
      await orStop(task.promise);
      signal.removeEventListener("abort", cancel);

      const address = URL.createObjectURL(await orStop(toBlob(canvas)));
      addresses.push(address);
      canvas.width = canvas.height = 0;

      const size = `${paper.width}pt ${paper.height}pt`;
      if (!sizes.includes(size)) sizes.push(size);
      const holder = sheet.createElement("div");
      holder.className = `p${sizes.indexOf(size)}`;
      const image = sheet.createElement("img");
      image.src = address;
      holder.append(image);
      sheet.body.append(holder);
      await orStop(image.decode());
      onProgress(pageNumber / pdf.numPages);
    }

    const style = sheet.createElement("style");
    style.textContent = paperStyles(sizes);
    sheet.head.append(style);

    printer.addEventListener("afterprint", cleanUp);
    printer.print();
    return cleanUp;
  } catch (cause) {
    cleanUp();
    throw cause;
  }
};
