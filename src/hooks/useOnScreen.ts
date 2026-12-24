import { useEffect, useState } from "react";
import type { RefObject } from "react";

/** True while the element is on screen or close to it. */
const useOnScreen = (ref: RefObject<Element | null>) => {
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setOnScreen(true);
      return;
    }
    // `scrollMargin` reaches past the edge of a scrolling sidebar. Browsers without it ignore it.
    const options = { scrollMargin: "400px" } as IntersectionObserverInit;
    const observer = new IntersectionObserver((entries) => setOnScreen(entries[entries.length - 1].isIntersecting), options);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return onScreen;
};

export default useOnScreen;
