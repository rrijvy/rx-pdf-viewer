import { FC } from "react";
import useRxPdf from "../../hooks/useRxPdf";
import { ButtonSlotProps, SlotProps } from "../../types";
import { FaMinus, FaPlus } from "../../assets/icons";
import SlotHost from "./slot";

/** Zooms in by one step. Disabled at maximum zoom and while rendering. */
export const ZoomInButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Zoom in", children } = props;
  const { zoomIn, canZoomIn } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "btn-icon"}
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

/** Zooms out by one step. Disabled at minimum zoom and while rendering. */
export const ZoomOutButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { container, className, style, title = "Zoom out", children } = props;
  const { zoomOut, canZoomOut } = useRxPdf();

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "btn-icon"}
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

/** Plain text: the current zoom, as a percentage. */
export const ZoomLevel: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { scale } = useRxPdf();

  return (
    <SlotHost container={container}>
      <span className={className ?? "mx"} style={style ?? { minWidth: "48px", textAlign: "center" }}>
        {Math.round(scale * 100)}%
      </span>
    </SlotHost>
  );
};

/** Minus / level / plus, grouped. */
export const ZoomControls: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;

  return (
    <SlotHost container={container}>
      <div className={className ?? "flex px"} style={style}>
        <ZoomOutButton className="btn-icon mr" />
        <ZoomLevel />
        <ZoomInButton className="btn-icon ml" />
      </div>
    </SlotHost>
  );
};
