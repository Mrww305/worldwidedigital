"use client";

import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import DynamicVHProvider from "./components/DynamicVHProvider";
import Nav from "./components/Nav";
import SiteFooter from "./components/SiteFooter";
import Seo from "./seo/Seo";
import { RouterProvider, useRouter } from "./router";
import { ThemeProvider, useTheme } from "./theme/ThemeProvider";

import HomePage from "./pages/HomePage";
import AboutPage from "./pages/AboutPage";
import ExperiencePage from "./pages/ExperiencePage";
import ProjectsPage from "./pages/ProjectsPage";
import LabPage from "./pages/LabPage";
import ContactPage from "./pages/ContactPage";
import NotFoundPage from "./pages/NotFoundPage";

/* three.js lives in its own lazy chunk — parsed after first paint. */
const WebGLBackground = lazy(() => import("./components/WebGLBackground"));

/* three.js r169 requires WebGL 2. Probe on a throwaway canvas and release the
 * context immediately so we never download/parse the 800 kB chunk — and never
 * crash the React tree — on browsers or devices where WebGL is unavailable. */
function supportsWebGL2(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

type BackgroundMode = "off" | "full" | "compact";

/* Safety net for failures after the probe (driver reset, GPU process crash,
 * chunk load failure): drop the decorative layer, keep the page intact. */
class BackgroundBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("[WebGLBackground] disabled after runtime error", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function RouteView() {
  const { path } = useRouter();

  switch (path) {
    case "/":
      return <HomePage />;
    case "/about":
      return <AboutPage />;
    case "/experience":
      return <ExperiencePage />;
    case "/projects":
      return <ProjectsPage />;
    case "/lab":
      return <LabPage />;
    case "/contact":
      return <ContactPage />;
    default:
      return <NotFoundPage />;
  }
}

function AppContent({
  initialPath,
  prerender,
}: {
  initialPath: string;
  prerender: boolean;
}) {
  const { theme } = useTheme();
  // Load the decorative three.js background (~824 kB) only after the visitor
  // interacts (scroll / pointer / key / touch), or shortly after the page has
  // loaded for idle viewers. Phones get the same scene on a lighter quality
  // preset — never skipped by feature detection alone. Skip only for
  // reduced-motion, metered/2G connections, devices without WebGL 2 and the
  // Editorial theme; never during prerender (the crawler must not pay for it).
  const [background, setBackground] = useState<BackgroundMode>("off");

  useEffect(() => {
    if (prerender || theme !== "deep-space" || background !== "off") return;
    // Guard against the first commit before the layout effect has synced the
    // theme from the pre-paint bootstrap attribute.
    if (document.documentElement.dataset.theme === "editorial") return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const metered =
      connection?.saveData === true || /(^|-)2g$/.test(connection?.effectiveType ?? "");
    if (reduceMotion || metered || !supportsWebGL2()) return;

    const enable = () =>
      setBackground(window.matchMedia("(max-width: 767px)").matches ? "compact" : "full");
    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "pointermove",
      "scroll",
      "wheel",
      "touchstart",
      "keydown",
    ];
    events.forEach((e) => window.addEventListener(e, enable, { passive: true, once: true }));

    // Idle viewers (no interaction yet): mount shortly after hydration. The
    // three.js chunk is lazy and low-priority, so it never blocks first paint,
    // while preloaded fonts keep their head start.
    const idleTimer = window.setTimeout(enable, 1200);

    return () => {
      events.forEach((e) => window.removeEventListener(e, enable));
      window.clearTimeout(idleTimer);
    };
  }, [background, prerender, theme]);

  return (
    <RouterProvider initialPath={initialPath}>
      <Seo />
      <DynamicVHProvider>
        <div className="app-shell relative min-h-screen bg-void font-body text-ink">
          {/* z-0 : interactive WebGL deep-space field (deferred to idle) */}
          {!prerender && theme === "deep-space" && background !== "off" && (
            <BackgroundBoundary>
              <Suspense fallback={null}>
                <WebGLBackground compact={background === "compact"} />
              </Suspense>
            </BackgroundBoundary>
          )}

          {/* z-1 : cinematic vignette above canvas, below content */}
          {theme === "deep-space" && <div className="vignette-overlay" aria-hidden="true" />}

          {/* z-50 : navigation + scroll progress */}
          <Nav />

          {/* z-10 : typography / content layer */}
          <main className="relative z-10">
            <RouteView />
          </main>

          <SiteFooter />

          {/* z-70 : film grain */}
          {theme === "deep-space" && <div className="noise-overlay" aria-hidden="true" />}
        </div>
      </DynamicVHProvider>
    </RouterProvider>
  );
}

export default function App({
  initialPath = "/",
  prerender = false,
}: {
  initialPath?: string;
  prerender?: boolean;
}) {
  return (
    <MotionConfig reducedMotion={prerender ? "always" : "user"}>
      <ThemeProvider>
        <AppContent initialPath={initialPath} prerender={prerender} />
      </ThemeProvider>
    </MotionConfig>
  );
}
