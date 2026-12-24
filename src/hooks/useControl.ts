import { useEffect } from "react";
import type { ControlName } from "../context/rxPdfContext";
import useInternals from "./useInternals";

/** Records that this control is on the page, so that a shortcut never does what the app does not offer. */
const useControl = (name: ControlName) => {
  const { registerControl } = useInternals();
  useEffect(() => registerControl(name), [registerControl, name]);
};

export default useControl;
