import { createContext } from "react";
import { RxPdfContextValue } from "../types";

/**
 * Carries the viewer state and actions from <RxPdfViewer> down to every slot,
 * so a host app never has to thread props through its own layout.
 */
export const RxPdfContext = createContext<RxPdfContextValue | null>(null);
