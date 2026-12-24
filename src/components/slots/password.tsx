import { useEffect, useRef, useState } from "react";
import type { FC, FormEvent } from "react";
import useControl from "../../hooks/useControl";
import useInternals from "../../hooks/useInternals";
import useRxPdf from "../../hooks/useRxPdf";
import type { SlotProps } from "../../types";
import SlotHost from "./slot";

/** Appears while a protected file waits for its password. Without it, such a file fails to load. */
export const PasswordForm: FC<SlotProps> = (props: SlotProps) => {
  const { container, className, style } = props;
  const { passwordRequest, submitPassword } = useRxPdf();
  const { scrollAreaRef } = useInternals();
  const [password, setPassword] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useControl("password");

  const isOpen = passwordRequest !== undefined;
  useEffect(() => {
    if (!isOpen) return;
    // Somebody may be typing elsewhere on the page while the file loads.
    const input = inputRef.current;
    if (!document.activeElement || document.activeElement.contains(input)) input?.focus({ preventScroll: true });
    return () => {
      setPassword("");
      if (document.activeElement === document.body) scrollAreaRef.current?.focus({ preventScroll: true });
    };
  }, [isOpen, scrollAreaRef]);

  if (!isOpen) return null;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitPassword(password);
    setPassword("");
  };

  return (
    <SlotHost container={container}>
      <form className={className ?? "rx-pdf-password-form"} style={style} onSubmit={onSubmit}>
        <label>
          <span>This file is protected. Type its password to open it.</span>
          <input
            className="rx-pdf-password-input"
            type="password"
            autoComplete="off"
            aria-label="Password"
            value={password}
            ref={inputRef}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {passwordRequest === "wrong" && <p role="alert">That password is wrong. Try again.</p>}
        <button className="rx-pdf-button" type="submit" disabled={!password}>
          Open
        </button>
      </form>
    </SlotHost>
  );
};
