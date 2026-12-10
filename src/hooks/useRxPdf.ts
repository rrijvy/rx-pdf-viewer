import { useContext } from "react";
import { RxPdfContext } from "../context/rxPdfContext";
import { RxPdfContextValue } from "../types";

/**
 * Read the viewer state and actions anywhere inside <RxPdfViewer>.
 * Use it to build controls of your own instead of the supplied slots.
 */
const useRxPdf = (): RxPdfContextValue => {
  const context = useContext(RxPdfContext);
  if (!context) {
    throw new Error("rx-pdf-viewer: useRxPdf must be called inside <RxPdfViewer>.");
  }
  return context;
};

export default useRxPdf;
