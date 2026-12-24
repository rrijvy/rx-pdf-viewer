import { useContext } from "react";
import { RxPdfInternalsContext } from "../context/rxPdfContext";

const useInternals = () => {
  const internals = useContext(RxPdfInternalsContext);
  if (!internals) throw new Error("rx-pdf-viewer: this part must be placed inside <RxPdfViewer>.");
  return internals;
};

export default useInternals;
