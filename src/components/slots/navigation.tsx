import { ChangeEvent, FC, KeyboardEvent, useEffect, useState } from "react";
import useRxPdf from "../../hooks/useRxPdf";
import { ButtonSlotProps, SlotProps } from "../../types";
import { ArrowLeft, ArrowRight } from "../../assets/icons";
import SlotHost from "./slot";

/** Goes back one page. Disabled on the first page and while rendering. */
export const PreviousPageButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Previous page", children } = props;
  const { previousPage, canGoPrevious } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "btn-icon"}
        style={style}
        type="button"
        title={title}
        disabled={!canGoPrevious}
        onClick={previousPage}
      >
        {children ?? <ArrowLeft />}
      </button>
    </SlotHost>
  );
};

/** Goes forward one page. Disabled on the last page and while rendering. */
export const NextPageButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Next page", children } = props;
  const { nextPage, canGoNext } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "btn-icon"}
        style={style}
        type="button"
        title={title}
        disabled={!canGoNext}
        onClick={nextPage}
      >
        {children ?? <ArrowRight />}
      </button>
    </SlotHost>
  );
};

/** A page number box. Commits on Enter or on blur, and rejects out-of-range values. */
export const PageInput: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { currentPage, totalPages, goToPage } = useRxPdf();
  const [draft, setDraft] = useState(currentPage.toString());

  useEffect(() => {
    setDraft(currentPage.toString());
  }, [currentPage]);

  const commit = () => {
    const value = parseInt(draft, 10);
    if (!Number.isNaN(value) && value >= 1 && value <= totalPages) {
      goToPage(value);
    } else {
      setDraft(currentPage.toString());
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") commit();
  };

  return (
    <SlotHost container={container}>
      <input
        className={className ?? "mx"}
        style={style}
        type="number"
        min={1}
        max={totalPages || 1}
        value={draft}
        title="Page number"
        onChange={(event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
    </SlotHost>
  );
};

/** Plain text: the total number of pages. */
export const PageCount: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { totalPages } = useRxPdf();

  return (
    <SlotHost container={container}>
      <span className={className ?? "mx"} style={style}>
        {totalPages}
      </span>
    </SlotHost>
  );
};

/** Prev / input / total / next, grouped. */
export const PageControls: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;

  return (
    <SlotHost container={container}>
      <div className={className ?? "flex px"} style={style}>
        <PreviousPageButton className="btn-icon mr" />
        <PageInput />
        <span className="mx">/</span>
        <PageCount />
        <NextPageButton className="btn-icon ml" />
      </div>
    </SlotHost>
  );
};
