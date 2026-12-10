import { FC, ReactNode } from "react";
import { SlotProps } from "../../types";
import { PageControls } from "./navigation";
import { ZoomControls } from "./zoom";
import SlotHost from "./slot";

type ToolbarSlotProps = SlotProps & {
  /** Replace the default contents with your own arrangement of slots. */
  children?: ReactNode;
};

/** The default toolbar: page controls plus zoom controls. */
const Toolbar: FC<ToolbarSlotProps> = (props: ToolbarSlotProps) => {
  const { container, className, style, children } = props;

  return (
    <SlotHost container={container}>
      <div className={className ?? "toolbar"} style={style}>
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
