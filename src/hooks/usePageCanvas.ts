import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { PDFPageProxy, RenderTask } from "pdfjs-dist";
import { canvasPixelRatio } from "../helpers/limits";
import useRxPdf from "./useRxPdf";
import useScreenPixelRatio from "./useScreenPixelRatio";

export type DrawState = "loading" | "ready" | "error";

type Options = {
  pageNumber: number;
  scale: number;
  enabled?: boolean;
  onError?: (error: Error, pageNumber: number) => void;
};

// A wheel or pinch zoom changes the scale many times a second. Drawing every step would make it stutter.
const SETTLE_DELAY = 120;

const empty = (host: HTMLElement | null) => {
  const canvas = host?.querySelector("canvas");
  // Browsers free a canvas's memory sooner when it is shrunk first.
  if (canvas) canvas.width = canvas.height = 0;
  host?.replaceChildren();
};

/**
 * Draws a page into `hostRef`. A new drawing cancels the one in progress, and the old picture stays,
 * stretched by CSS, until the new one is complete.
 */
const usePageCanvas = (hostRef: RefObject<HTMLElement | null>, options: Options): DrawState => {
  const { pageNumber, scale, enabled = true, onError } = options;
  const { pdf, rotation } = useRxPdf();
  const screenRatio = useScreenPixelRatio();
  const [state, setState] = useState<DrawState>("loading");

  const lastRequestRef = useRef(-Infinity);

  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!pdf || !enabled || !host) return;

    let cancelled = false;
    let task: RenderTask | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const now = performance.now();
    const isRapid = now - lastRequestRef.current < SETTLE_DELAY * 2;
    lastRequestRef.current = now;

    const draw = async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;

        const viewport = page.getViewport({ scale, rotation: (page.rotate + rotation) % 360 });
        const ratio = canvasPixelRatio(viewport.width, viewport.height, screenRatio);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(Math.floor(viewport.width * ratio), 1);
        canvas.height = Math.max(Math.floor(viewport.height * ratio), 1);
        if (!host.firstChild) host.append(canvas);

        task = page.render({
          canvas,
          viewport,
          transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
        });
        await task.promise;
        if (cancelled) return;

        if (host.firstChild !== canvas) {
          empty(host);
          host.append(canvas);
        }
        setState("ready");
      } catch (cause) {
        if (cancelled) return;
        empty(host);
        setState("error");
        onErrorRef.current?.(cause instanceof Error ? cause : new Error(String(cause)), pageNumber);
      }
    };
    // The stretched old picture stands in while waiting. Without one, there is nothing to look at.
    if (isRapid && host.firstChild) timer = setTimeout(draw, SETTLE_DELAY);
    else void draw();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      task?.cancel();
    };
  }, [pdf, pageNumber, scale, rotation, screenRatio, enabled, hostRef]);

  // After the effect above, so that a drawing is cancelled before its page is released.
  useEffect(() => {
    if (!pdf || !enabled) return;
    const host = hostRef.current;
    let page: PDFPageProxy | undefined;
    pdf.getPage(pageNumber).then(
      (loaded) => (page = loaded),
      () => {}
    );
    return () => {
      empty(host);
      setState("loading");
      page?.cleanup();
    };
  }, [pdf, pageNumber, rotation, enabled, hostRef]);

  return state;
};

export default usePageCanvas;
