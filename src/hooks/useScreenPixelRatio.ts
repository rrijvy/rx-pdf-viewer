import { useEffect, useState } from "react";

const read = () => (typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);

/** Follows the browser zoom, and a window moved to another screen. */
const useScreenPixelRatio = () => {
  const [ratio, setRatio] = useState(read);

  useEffect(() => {
    const query = window.matchMedia?.(`(resolution: ${ratio}dppx)`);
    const update = () => setRatio(read());
    query?.addEventListener?.("change", update);
    return () => query?.removeEventListener?.("change", update);
  }, [ratio]);

  return ratio;
};

export default useScreenPixelRatio;
