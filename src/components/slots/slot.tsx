import { FC, ReactNode } from "react";
import { createPortal } from "react-dom";

type SlotHostProps = {
  container?: Element | DocumentFragment | null;
  children: ReactNode;
};

/**
 * Renders children in place, or portals them into `container` when the host
 * app's target node sits outside the React tree.
 */
const SlotHost: FC<SlotHostProps> = ({ container, children }) => {
  if (container) return createPortal(children, container);
  return <>{children}</>;
};

export default SlotHost;
