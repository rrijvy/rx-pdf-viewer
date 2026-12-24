import { useContext } from "react";
import { RxPdfContext } from "../context/rxPdfContext";
import type { RxPdfContextValue } from "../types";

const useRxPdf = (): RxPdfContextValue => {
  const context = useContext(RxPdfContext);
  if (!context) {
    throw new Error("rx-pdf-viewer: useRxPdf must be called inside <RxPdfViewer>.");
  }
  return context;
};

export default useRxPdf;
