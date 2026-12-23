import { MouseEvent, FC } from "react";
import { PdfPageViewerProps } from "../../types";
import { FaMinus, FaPlus } from "../../assets/icons";

const ZoomControl: FC<PdfPageViewerProps> = (props: PdfPageViewerProps) => {
  const { pdfViewerHook } = props;

  const zoomIn = (event: MouseEvent<HTMLButtonElement>): void => {
    if (pdfViewerHook.pdfControls.IsPageRendering) return;
    pdfViewerHook.pdfControls?.ZoomIn();
  };

  const zoomOut = (event: MouseEvent<HTMLButtonElement>): void => {
    if (pdfViewerHook.pdfControls.IsPageRendering) return;
    pdfViewerHook.pdfControls?.ZoomOut();
  };

  return (
    <div className="flex px" ref={pdfViewerHook.refs.zoomControl}>
      <button className="btn-icon mr" type="button" title="Zoom out" aria-label="Zoom out" onClick={zoomOut}>
        <FaMinus />
      </button>
      <span className="mx" ref={pdfViewerHook.refs.zoomLevel} style={{ minWidth: "20px", textAlign: "center" }}>
        {"ZOOM LEVEL"}
      </span>
      <button className="btn-icon ml" type="button" title="Zoom in" aria-label="Zoom in" onClick={zoomIn}>
        <FaPlus />
      </button>
    </div>
  );
};

export default ZoomControl;
