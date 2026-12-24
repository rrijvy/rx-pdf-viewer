import { useEffect, useRef } from "react";
import type { FC } from "react";
import { ShortcutsContext } from "../../context/rxPdfContext";
import useInternals from "../../hooks/useInternals";
import useRxPdf from "../../hooks/useRxPdf";
import useShortcuts from "../../hooks/useShortcuts";
import type { ButtonSlotProps, FrameSlotProps } from "../../types";
import { EnterFullScreenIcon, ExitFullScreenIcon } from "../../assets/icons";
import SlotHost from "./slot";

const Frame: FC<FrameSlotProps> = (props: FrameSlotProps) => {
  const { container, className, style, shortcuts = false, autoFocus = false, children } = props;
  const { registerFrame } = useInternals();

  const frameRef = useRef<HTMLDivElement>(null);
  const activity = useShortcuts(frameRef, shortcuts);

  useEffect(() => {
    registerFrame(frameRef.current);
    return () => registerFrame(null);
  }, [registerFrame]);

  useEffect(() => {
    if (autoFocus) frameRef.current?.focus({ preventScroll: true });
    // Only when the frame first appears.
  }, []);

  return (
    <SlotHost container={container}>
      <ShortcutsContext.Provider value={shortcuts}>
        <div
          className={className ?? "rx-pdf-frame"}
          style={{ outline: "none", ...style }}
          ref={frameRef}
          tabIndex={-1}
          {...activity}
        >
          {children}
        </div>
      </ShortcutsContext.Provider>
    </SlotHost>
  );
};

export const FullScreenButton: FC<ButtonSlotProps> = (props: ButtonSlotProps) => {
  const { isFullScreen, canFullScreen, toggleFullScreen } = useRxPdf();
  const { container, className, style, title = isFullScreen ? "Exit full screen" : "Full screen", children } = props;

  return (
    <SlotHost container={container}>
      <button
        className={className ?? "rx-pdf-button"}
        style={style}
        type="button"
        title={title}
        disabled={!canFullScreen}
        onClick={toggleFullScreen}
      >
        {children ?? (isFullScreen ? <ExitFullScreenIcon /> : <EnterFullScreenIcon />)}
      </button>
    </SlotHost>
  );
};

export default Frame;
