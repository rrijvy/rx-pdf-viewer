import { useEffect, useState } from "react";
import type { ChangeEvent, FC, KeyboardEvent } from "react";
import useRxPdf from "../../hooks/useRxPdf";
import type { ButtonSlotProps, SlotProps } from "../../types";
import { ArrowLeft, ArrowRight } from "../../assets/icons";
import SlotHost from "./slot";

export const PreviousPageButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Previous page", children } = props;
  const { previousPage, canGoPrevious } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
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

export const NextPageButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Next page", children } = props;
  const { nextPage, canGoNext } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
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
        className={className ?? "rx-pdf-page-input"}
        style={style}
        type="number"
        min={1}
        max={totalPages || 1}
        value={draft}
        title="Page number"
        onChange={(event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value)}
        // Otherwise leaving the box would scroll back to the top of the page.
        onBlur={() => draft !== currentPage.toString() && commit()}
        onKeyDown={onKeyDown}
      />
    </SlotHost>
  );
};

export const PageCount: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { totalPages } = useRxPdf();

  return (
    <SlotHost container={container}>
      <span className={className} style={style}>
        {totalPages}
      </span>
    </SlotHost>
  );
};

export const PageControls: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;

  return (
    <SlotHost container={container}>
      <div className={className ?? "rx-pdf-group"} style={style}>
        <PreviousPageButton />
        <PageInput />
        <span>/</span>
        <PageCount />
        <NextPageButton />
      </div>
    </SlotHost>
  );
};
