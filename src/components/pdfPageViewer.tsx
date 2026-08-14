import { FC } from "react";
import { PdfPageViewerProps } from "../types";

const PdfPageViewer: FC<PdfPageViewerProps> = (props: PdfPageViewerProps) => {
  const { pdfViewerHook } = props;
  return (
    <div className="pdf-viewer-wrapper">
      <div className="pdf-list-wrapper" ref={pdfViewerHook.refs.pdfPagesWrapper}></div>
      <div className="pdf-viewer">
        <div className="pdf-page">
          <canvas ref={pdfViewerHook.refs.canvas} />
          <div ref={pdfViewerHook.refs.textLayer} />
        </div>
      </div>
    </div>
  );
};

export default PdfPageViewer;
