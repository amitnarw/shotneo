import { useEffect, useState } from "react";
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

function MastheadNav({ route, go }: { route: Route; go: (next: Route) => void }) {
  return (
    <nav>
      <button
        type="button"
        className={route === "build" ? "active" : ""}
        onClick={() => go("build")}
      >
        Build a set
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
    const sync = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function go(next: Route) {
    setRoute(next);
    if (window.location.hash !== HASHES[next]) {
      window.history.replaceState(null, "", HASHES[next]);
    }
  }

  return (
    <main className={route === "build" ? "main-studio" : undefined}>
      {route === "build" ? (
        // The build route owns the viewport: header / body / action bar. Other routes
        // keep the original document-flow layout.
        <div className="studio">
          <header className="masthead studio-header">
            <div>
              <h1>shotneo</h1>
              <p className="muted">
                Upload screenshots, get store-ready images. Everything runs in your browser.
              </p>
            </div>
            <div id="studio-header-actions" className="studio-header-actions" />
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
                <p className="muted">
                  Upload screenshots, get store-ready images. Everything runs in your browser.
                </p>
              </div>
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
        Store sizes verified December 2026 against App Store Connect and Play Console help.
        Your screenshots are rendered in this tab and never uploaded.
        <span className="footer-links">
          <a href="#/privacy">Privacy</a>
          <a href="#/terms">Terms</a>
          <a href="#/legal/device-frames">Device frames</a>
        </span>
      </footer>
    </main>
  );
}
