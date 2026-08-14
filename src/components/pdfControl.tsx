import { FC } from "react";
import { PdfPageViewerProps } from "../types";
import NavigationControl from "./controls/navigationControl";
import ZoomControl from "./controls/zoomControl";

const PdfControl: FC<PdfPageViewerProps> = (props: PdfPageViewerProps) => {
  const { pdfViewerHook } = props;

  return (
    <div className="toolbar">
      <NavigationControl pdfViewerHook={pdfViewerHook} />
      <ZoomControl pdfViewerHook={pdfViewerHook} />
    </div>
  );
};

export default PdfControl;
