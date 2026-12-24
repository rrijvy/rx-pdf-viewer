import type { FC, ReactNode } from "react";
import { createPortal } from "react-dom";

type SlotHostProps = {
  container?: Element | DocumentFragment | null;
  children: ReactNode;
};

const SlotHost: FC<SlotHostProps> = ({ container, children }) => {
  if (container) return createPortal(children, container);
  return <>{children}</>;
};

export default SlotHost;
