import type { FC } from "react";
import useRxPdf from "../../hooks/useRxPdf";
import type { RotateButtonSlotProps } from "../../types";
import { RotateLeftIcon, RotateRightIcon } from "../../assets/icons";
import SlotHost from "./slot";

export const RotateButton: FC<RotateButtonSlotProps> = (props: RotateButtonSlotProps) => {
  const { direction = "right" } = props;
  const { container, className, style, title = `Rotate ${direction}`, children } = props;
  const { rotateLeft, rotateRight } = useRxPdf();
  const left = direction === "left";

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={title}
        onClick={left ? rotateLeft : rotateRight}
      >
        {children ?? (left ? <RotateLeftIcon /> : <RotateRightIcon />)}
      </button>
    </SlotHost>
  );
};
