"use client";

import { useTheme } from "../theme/ThemeProvider";

/* Two-state labeled theme switch (DEEP SPACE / EDITORIAL).
   Rendered as a two-button group so both labels are exposed to assistive
   tech and either state can be selected directly. */
export default function ThemeToggle({
  className = "",
  fullWidth = false,
}: {
  className?: string;
  fullWidth?: boolean;
}) {
  const { theme, setTheme } = useTheme();
  const isDeepSpace = theme === "deep-space";
  const isEditorial = theme === "editorial";

  const optionClass = (active: boolean, divider: boolean) =>
    `flex items-center justify-center px-2.5 py-1.5 font-mono text-[11px] tracking-[0.16em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal ${
      divider ? "border-l border-line" : ""
    } ${active ? "bg-signal/10 text-signal" : "text-faint hover:text-ink"}`;

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={`theme-toggle pointer-events-auto ${
        fullWidth ? "flex w-full" : "inline-flex"
      } items-center border border-line bg-panel backdrop-blur-md ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme("deep-space")}
        aria-pressed={isDeepSpace}
        className={`${optionClass(isDeepSpace, false)} ${fullWidth ? "flex-1" : ""}`}
      >
        DEEP SPACE
      </button>
      <button
        type="button"
        onClick={() => setTheme("editorial")}
        aria-pressed={isEditorial}
        className={`${optionClass(isEditorial, true)} ${fullWidth ? "flex-1" : ""}`}
      >
        EDITORIAL
      </button>
    </div>
  );
}
