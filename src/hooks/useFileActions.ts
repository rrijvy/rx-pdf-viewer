import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import pdfjsLib from "../pdf";
import { printDocument } from "../helpers/printDocument";
import type { ViewerTask } from "../types";

type Options = {
  pdf: PDFDocumentProxy | undefined;
  documentSrc: string | ArrayBuffer;
  fileName: string | undefined;
  onError: ((error: Error, during: ViewerTask) => void) | undefined;
};

// Long enough for the browser to have started saving the file.
const RELEASE_DELAY = 60_000;

const withExtension = (name: string) => (/\.pdf$/i.test(name) ? name : `${name}.pdf`);

const toError = (cause: unknown) => (cause instanceof Error ? cause : new Error(String(cause)));

/** Saving and printing the document that is open. */
const useFileActions = (options: Options) => {
  const { pdf } = options;
  const [printProgress, setPrintProgress] = useState<number>();

  const latestRef = useRef(options);
  useEffect(() => {
    latestRef.current = options;
  });

  const getFileName = useCallback(async () => {
    const { pdf, documentSrc, fileName } = latestRef.current;
    if (fileName) return withExtension(fileName);
    const fromServer = (await pdf?.getMetadata().catch(() => undefined)) as
      | { contentDispositionFilename?: string | null }
      | undefined;
    if (fromServer?.contentDispositionFilename) return withExtension(fromServer.contentDispositionFilename);
    return typeof documentSrc === "string" ? pdfjsLib.getPdfFilenameFromUrl(documentSrc) : "document.pdf";
  }, []);

  const download = useCallback(async () => {
    const { pdf } = latestRef.current;
    if (!pdf) return;
    try {
      const [data, name] = await Promise.all([pdf.getData(), getFileName()]);
      const address = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = address;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(address), RELEASE_DELAY);
    } catch (cause) {
      latestRef.current.onError?.(toError(cause), "download");
    }
  }, [getFileName]);

  const printingRef = useRef<AbortController | undefined>(undefined);
  const cleanUpRef = useRef<(() => void) | undefined>(undefined);

  const cancelPrint = useCallback(() => printingRef.current?.abort(), []);

  const print = useCallback(async () => {
    const { pdf } = latestRef.current;
    if (!pdf || printingRef.current) return;
    // Not every browser says when its print window has closed.
    cleanUpRef.current?.();

    const controller = new AbortController();
    printingRef.current = controller;
    setPrintProgress(0);
    try {
      cleanUpRef.current = await printDocument(pdf, {
        signal: controller.signal,
        title: await getFileName(),
        onProgress: (progress) => setPrintProgress(Math.floor(progress * 100) / 100),
      });
    } catch (cause) {
      if (!controller.signal.aborted) latestRef.current.onError?.(toError(cause), "print");
    } finally {
      printingRef.current = undefined;
      setPrintProgress(undefined);
    }
  }, [getFileName]);

  useEffect(
    () => () => {
      printingRef.current?.abort();
      cleanUpRef.current?.();
      cleanUpRef.current = undefined;
    },
    [pdf]
  );

  return { download, print, cancelPrint, printProgress, getFileName };
};

export default useFileActions;
