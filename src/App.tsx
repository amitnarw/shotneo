import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY } from "./app/LandingScreen";
import SetBuilder from "./app/SetBuilder";
import LandingScreen from "./app/LandingScreen";
import ValidatorScreen from "./app/ValidatorScreen";
import { DeviceFramesPage, PrivacyPage, TermsPage } from "./app/LegalPages";
import AdSlot, { SponsorSlot } from "./app/components/AdSlot";
import { SPONSOR, adsEnabled } from "./app/ads";

type Route = "landing" | "build" | "check" | "privacy" | "frames" | "terms";

const HASHES: Record<Route, string> = {
  landing: "#/",
  build: "#/build",
  check: "#/validate",
  privacy: "#/privacy",
  frames: "#/legal/device-frames",
  terms: "#/terms",
};

function routeFromHash(): Route {
  const path = window.location.hash.replace(/^#\/?/, "");
  if (path === "" || path === "landing") return "landing";
  if (path === "validate") return "check";
  if (path === "privacy") return "privacy";
  if (path === "legal/device-frames") return "frames";
  if (path === "terms") return "terms";
  if (path === "build") return "build";
  return "landing";
}

/** Theme switch for the builder header and the small mastheads. The landing
 *  page carries its own copy in its nav; both write the same storage key and
 *  the same data-theme attribute the pre-paint script in index.html reads. */
function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return "light";
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch {
      /* storage blocked: follow the OS below */
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  function flip() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* theme lasts for this tab only */
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={theme === "dark"}
      aria-label="Dark theme"
      onClick={flip}
    >
      {theme === "dark" ? (
        <Sun size={16} aria-hidden="true" />
      ) : (
        <Moon size={16} aria-hidden="true" />
      )}
      <span className="toggle-label">Dark theme</span>
    </button>
  );
}

function MastheadNav({ route, go }: { route: Route; go: (next: Route) => void }) {
  return (
    <nav>
      <button
        type="button"
        className={route === "build" ? "active" : ""}
        onClick={() => go("build")}
      >
        Make a set
      </button>
      <button
        type="button"
        className={route === "check" ? "active" : ""}
        onClick={() => go("check")}
      >
        Check sizes
      </button>
    </nav>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);

  // No router dependency: the hash is the route. It makes /#/validate and the legal
  // pages linkable, and the back button behaves.
  useEffect(() => {
    const sync = () => {
      const next = routeFromHash();
      setRoute((current) => {
        if (next !== current) window.scrollTo(0, 0);
        return next;
      });
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function go(next: Route) {
    setRoute(next);
    window.scrollTo(0, 0);
    if (window.location.hash !== HASHES[next]) {
      window.history.replaceState(null, "", HASHES[next]);
    }
  }

  // The skip link moves focus instead of changing the hash: the hash is the
  // router here, so a plain anchor would navigate away from the builder.
  function skipToContent(event: { preventDefault(): void }) {
    event.preventDefault();
    const target = document.getElementById(route === "build" ? "studio-stage" : "main");
    target?.focus();
    target?.scrollIntoView();
  }

  return (
    <main id="main" tabIndex={-1} className={route === "build" ? "main-studio" : undefined}>
      <a className="skip-link" href="#main" onClick={skipToContent}>
        Skip to content
      </a>
      {route === "build" ? (
        // The build route owns the viewport: header / body / action bar. Other routes
        // keep the original document-flow layout.
        <div className="studio">
          <header className="masthead studio-header">
            <div>
              <h1>shotneo</h1>
            </div>
            <div id="studio-header-actions" className="studio-header-actions" />
            <ThemeToggle />
            <MastheadNav route={route} go={go} />
          </header>
          <SetBuilder />
        </div>
      ) : (
        <>
          {route !== "landing" && (
            <header className="masthead">
              <div>
                <h1>shotneo</h1>
                <p className="muted">App Store and Google Play screenshots, made in your browser.</p>
              </div>
              <ThemeToggle />
              <MastheadNav route={route} go={go} />
            </header>
          )}

          {route === "landing" && <LandingScreen onBuild={() => go("build")} />}
          {route === "check" && <ValidatorScreen />}
          {route === "privacy" && <PrivacyPage onBack={() => go("build")} />}
          {route === "frames" && <DeviceFramesPage onBack={() => go("build")} />}
          {route === "terms" && <TermsPage onBack={() => go("build")} />}
        </>
      )}

      <SponsorSlot sponsor={SPONSOR} />
      <AdSlot enabled={route !== "build" && adsEnabled()} />

      <footer className="muted small">
        Sizes checked December 2026. Your screenshots stay in this tab and never get uploaded.
        <span className="footer-links">
          <a href="#/privacy">Privacy</a>
          <a href="#/terms">Terms</a>
          <a href="#/legal/device-frames">Device frames</a>
        </span>
      </footer>
    </main>
  );
}
