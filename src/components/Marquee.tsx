"use client";

import { useEffect, useRef, useState } from "react";
import { MARQUEE_KEYWORDS } from "../data/cv";
import { useTheme } from "../theme/ThemeProvider";

function Track({ reverse, className }: { reverse?: boolean; className?: string }) {
  const row = [...MARQUEE_KEYWORDS, ...MARQUEE_KEYWORDS];
  const trackRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>();
  const positionRef = useRef(0);
  const [useJS, setUseJS] = useState(false);
  const { theme } = useTheme();
  const paused = theme === "editorial";

  useEffect(() => {
    if (paused) return;
    const track = trackRef.current;
    if (!track) return;

    // Detect if CSS animation is actually running
    // On some mobile browsers, animations get throttled/stopped
    const checkAnimation = () => {
      const computedStyle = window.getComputedStyle(track);
      const animationName = computedStyle.animationName;
      const animationPlayState = computedStyle.animationPlayState;

      // If CSS animation is not available or paused, switch to JS
      if (!animationName || animationName === "none" || animationPlayState === "paused") {
        setUseJS(true);
      }
    };

    // Check after a short delay to let CSS animation initialize
    const timeout = setTimeout(checkAnimation, 100);

    // Also check when page becomes visible (mobile browsers pause animations when hidden)
    const handleVisibility = () => {
      if (document.hidden) return;
      // Re-check animation state when page becomes visible
      const computedStyle = window.getComputedStyle(track);
      const animationPlayState = computedStyle.animationPlayState;
      if (animationPlayState === "paused") {
        // Force restart CSS animation by toggling class
        track.style.animation = "none";
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        track.offsetHeight; // force reflow
        track.style.animation = "";
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [paused]);

  useEffect(() => {
    if (!useJS || paused) return;
    const track = trackRef.current;
    if (!track) return;

    // Disable CSS animation when using JS fallback
    track.style.animation = "none";

    const speed = reverse ? 0.8 : 1.0;
    const totalWidth = track.scrollWidth / 2;

    const animate = () => {
      if (reverse) {
        positionRef.current += speed;
        if (positionRef.current >= totalWidth) {
          positionRef.current = 0;
        }
      } else {
        positionRef.current -= speed;
        if (positionRef.current <= -totalWidth) {
          positionRef.current = 0;
        }
      }
      track.style.transform = `translate3d(${positionRef.current}px, 0, 0)`;
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [useJS, reverse, paused]);

  return (
    <div className="overflow-hidden border-y border-line py-2.5">
      <div
        ref={trackRef}
        className={`marquee-inner flex w-max items-center whitespace-nowrap ${
          reverse ? "marquee-track-rev" : "marquee-track"
        } ${className ?? ""}`}
      >
        {row.map((word, i) => (
          <span key={`${word}-${i}`} className="flex shrink-0 items-center">
            <span className="px-6 font-mono text-[11px] font-medium tracking-[0.4em] text-dim inherit-color">
              {word}
            </span>
            <span className="text-signal/60">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Marquee() {
  return (
    <section aria-label="Core keywords ticker" className="keyword-ticker relative z-10 my-0">
      <div className="ticker-animated">
        <Track />
        <Track reverse className="text-marquee-secondary" />
      </div>

      {/* Editorial: static wrapped list, no motion. Both variants stay in the
          DOM so the pre-paint theme attribute decides via CSS (also with JS off). */}
      <div className="ticker-static border-y border-line px-5 py-5 md:px-10">
        <ul className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2.5 font-mono text-[11px] font-medium tracking-[0.18em] text-dim">
          {MARQUEE_KEYWORDS.map((word, i) => (
            <li key={word} className="flex items-center gap-5">
              <span>{word}</span>
              {i < MARQUEE_KEYWORDS.length - 1 ? (
                <span className="text-signal/60" aria-hidden="true">
                  ✦
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
