import { createContext } from "react";
import { RxPdfContextValue } from "../types";

export const RxPdfContext = createContext<RxPdfContextValue | null>(null);
