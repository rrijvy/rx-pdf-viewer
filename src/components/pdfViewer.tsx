import "pdfjs-dist/web/pdf_viewer.css";
import "../styles.css";
import { FC } from "react";
import { PdfViewerProps } from "../types";
import useRxPdfViewer from "../hooks/useRxPdfViewer";
import NavigationControl from "./controls/navigationControl";
import ZoomControl from "./controls/zoomControl";
import PdfPageViewer from "./pdfPageViewer";

const PdfViewer: FC<PdfViewerProps> = (props: PdfViewerProps) => {
  const pdfViewerHook = useRxPdfViewer({ workerSrc: props.workerSrc, documentSrc: props.documentSrc, onError: props.onError });
  const showToolbar = props.showToolbar ?? true;

  return (
    <div style={{ height: "100vh" }} className={showToolbar ? undefined : "pdf-viewer-no-toolbar"}>
      {showToolbar && (
        <div className="toolbar">
          {props.documentName && <div className="flex px">{props.documentName}</div>}
          <NavigationControl pdfViewerHook={pdfViewerHook} />
          <ZoomControl pdfViewerHook={pdfViewerHook} />
        </div>
      )}
      <PdfPageViewer pdfViewerHook={pdfViewerHook} />
    </div>
  );
};

export default PdfViewer;
