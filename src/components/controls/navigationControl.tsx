import { MouseEvent, FocusEvent, FC, useId } from "react";
import { PdfPageViewerProps } from "../../types";
import { ArrowLeft, ArrowRight } from "../../assets/icons";

const NavigationControl: FC<PdfPageViewerProps> = (props: PdfPageViewerProps) => {
  const { pdfViewerHook } = props;
  const pageNumberInputId = useId();

  const renderPreviousPage = (event: MouseEvent<HTMLButtonElement>): void => {
    if (pdfViewerHook.pdfControls.IsPageRendering) return;
    pdfViewerHook.pdfControls?.RenderPreviousPage();
  };

  const renderNextPage = (event: MouseEvent<HTMLButtonElement>): void => {
    if (pdfViewerHook.pdfControls.IsPageRendering) return;
    pdfViewerHook.pdfControls?.RenderNextPage();
  };

  const jumpToPage = (event: FocusEvent<HTMLInputElement>): void => {
    if (pdfViewerHook.pdfControls?.IsPageRendering) return;
    if (event.target.value) {
      const value = parseInt(event.target.value);
      pdfViewerHook.pdfControls?.JumpToPage(value);
      if (value >= 1 && value <= (pdfViewerHook.pdfControls?.TotalPages ?? 0)) {
        if (pdfViewerHook.refs.pageNoInput.current) {
          pdfViewerHook.refs.pageNoInput.current.value = value.toString();
        }
      } else {
        if (pdfViewerHook.refs.pageNoInput.current) {
          pdfViewerHook.refs.pageNoInput.current.value = (pdfViewerHook.pdfControls?.CurrentPageNumber ?? 1).toString();
        }
      }
    }
  };

  return (
    <div className="flex px">
      <button className="btn-icon mr" type="button" title="Previous page" aria-label="Previous page" onClick={renderPreviousPage}>
        <ArrowLeft />
      </button>
      <label htmlFor={pageNumberInputId} className="visually-hidden">
        Page number
      </label>
      <input
        id={pageNumberInputId}
        className="pdf-page-number-input mx bg-Black"
        type="number"
        placeholder="0"
        onBlur={jumpToPage}
        ref={pdfViewerHook.refs.pageNoInput}
      />
      <span className="mx">/</span>
      <span className="mx" ref={pdfViewerHook.refs.totalPages}></span>
      <button className="btn-icon ml" type="button" title="Next page" aria-label="Next page" onClick={renderNextPage}>
        <ArrowRight />
      </button>
    </div>
  );
};

export default NavigationControl;
