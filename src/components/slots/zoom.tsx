import { useEffect, useState } from "react";
import type { ChangeEvent, FC, FocusEvent, KeyboardEvent } from "react";
import { clampScale } from "../../helpers/limits";
import useRxPdf from "../../hooks/useRxPdf";
import type { ButtonSlotProps, SlotProps } from "../../types";
import { FaMinus, FaPlus, FitPageIcon, FitWidthIcon } from "../../assets/icons";
import SlotHost from "./slot";

export const ZoomInButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Zoom in", children } = props;
  const { zoomIn, canZoomIn } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={title}
        disabled={!canZoomIn}
        onClick={zoomIn}
      >
        {children ?? <FaPlus />}
      </button>
    </SlotHost>
  );
};

export const ZoomOutButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Zoom out", children } = props;
  const { zoomOut, canZoomOut } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={title}
        disabled={!canZoomOut}
        onClick={zoomOut}
      >
        {children ?? <FaMinus />}
      </button>
    </SlotHost>
  );
};

export const ZoomLevel: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { scale } = useRxPdf();

  return (
    <SlotHost container={container}>
      <span className={className ?? "rx-pdf-zoom-level"} style={style}>
        {percent(scale)}
      </span>
    </SlotHost>
  );
};

const percent = (scale: number) => `${Math.round(scale * 100)}%`;

/** The zoom as a box to type in. Values out of range move to the nearest allowed one. */
export const ZoomInput: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { scale, setScale } = useRxPdf();
  const shown = percent(scale);
  const [draft, setDraft] = useState(shown);

  useEffect(() => {
    setDraft(shown);
  }, [shown]);

  const commit = () => {
    // The box shows a rounded value, which must not replace the exact one.
    if (draft === shown) return;
    const value = parseFloat(draft.replace(",", ".")) / 100;
    const next = value > 0 ? clampScale(value) : scale;
    if (next !== scale) setScale(next);
    setDraft(percent(next));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") commit();
    if (event.key === "Escape") setDraft(shown);
  };

  return (
    <SlotHost container={container}>
      <input
        className={className ?? "rx-pdf-zoom-input"}
        style={style}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={draft}
        title="Zoom"
        onFocus={(event: FocusEvent<HTMLInputElement>) => event.target.select()}
        onChange={(event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
    </SlotHost>
  );
};

export const FitButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { fit, setFit } = useRxPdf();
  const next = fit === "page" ? "width" : "page";
  const { container, className, style, title = next === "page" ? "Fit to page" : "Fit to width", children } = props;

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={title}
        onClick={() => setFit(next)}
      >
        {children ?? (next === "page" ? <FitPageIcon /> : <FitWidthIcon />)}
      </button>
    </SlotHost>
  );
};

export const ZoomControls: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;

  return (
    <SlotHost container={container}>
      <div className={className ?? "rx-pdf-group"} style={style}>
        <ZoomOutButton />
        <ZoomInput />
        <ZoomInButton />
      </div>
    </SlotHost>
  );
};
