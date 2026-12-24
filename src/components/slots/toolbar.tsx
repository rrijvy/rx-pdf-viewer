import type { FC, ReactNode } from "react";
import type { SlotProps } from "../../types";
import { PageControls } from "./navigation";
import { ZoomControls } from "./zoom";
import SlotHost from "./slot";

type ToolbarSlotProps = SlotProps & {
  children?: ReactNode;
};

const Toolbar: FC<ToolbarSlotProps> = (props: ToolbarSlotProps) => {
  const { container, className, style, children } = props;

  return (
    <SlotHost container={container}>
      <div className={className ?? "rx-pdf-toolbar"} style={style}>
        {children ?? (
          <>
            <PageControls />
            <ZoomControls />
          </>
        )}
      </div>
    </SlotHost>
  );
};

export default Toolbar;
