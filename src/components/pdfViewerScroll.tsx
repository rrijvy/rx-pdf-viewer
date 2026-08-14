import { FC, useEffect, useRef } from "react";
import { PDFDocumentProxy } from "pdfjs-dist";
import { PdfViewerProps } from "../types";
import ControlHelper from "../helpers/controlHelpers";
import pdfjsLib from "../pdf";

const PdfViewerScroll: FC<PdfViewerProps> = (props) => {
  const pdfPagesWrapper = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<PDFDocumentProxy>();
  const controlHelperRef = useRef<ControlHelper>();

  useEffect(() => {
    (async () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = props.workerSrc;
      pdfRef.current = await pdfjsLib.getDocument(props.documentSrc).promise;
      controlHelperRef.current = new ControlHelper();
      controlHelperRef.current.TotalPages = pdfRef.current.numPages;
      renderPageList();
    })();

    return () => {
      pdfRef.current?.destroy();
    };
  }, [props.documentSrc, props.workerSrc]);

  const renderPageList = () => {
    if (pdfRef.current && pdfPagesWrapper.current && controlHelperRef.current) {
      pdfPagesWrapper.current.replaceChildren();
      for (let i = 1; i <= controlHelperRef.current.TotalPages; i++) {
        const newCanvas = document.createElement("canvas");
        const newDiv = document.createElement("div");
        newDiv.innerHTML = i.toString();
        newDiv.classList.add("pb");
        newCanvas.classList.add("pdf-list-item");
        let scale = 0.18,
          canvas = newCanvas,
          ctx = newCanvas?.getContext("2d");
        pdfRef.current.getPage(i).then((page) => {
          if (!ctx) return;
          let viewport = page.getViewport({ scale: scale });
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          let renderContext = {
            canvasContext: ctx,
            viewport: viewport,
          };
          page.render(renderContext);
        });
        pdfPagesWrapper.current.appendChild(newCanvas);
        pdfPagesWrapper.current.appendChild(newDiv);
      }
    }
  };

  return <div className="pdf-list-wrapper" ref={pdfPagesWrapper}></div>;
};

export default PdfViewerScroll;
