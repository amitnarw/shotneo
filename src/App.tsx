import { useEffect, useState } from "react";
import SetBuilder from "./app/SetBuilder";
import ValidatorScreen from "./app/ValidatorScreen";

type Tab = "build" | "check";

function tabFromHash(): Tab {
  return window.location.hash.replace(/^#\/?/, "") === "validate" ? "check" : "build";
}

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);

  // The validator is the shareable page; keep the URL honest so /#/validate can be
  // linked from a blog post without shipping a router.
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function go(next: Tab) {
    setTab(next);
    const hash = next === "check" ? "#/validate" : "#/build";
    if (window.location.hash !== hash) window.history.replaceState(null, "", hash);
  }

  return (
    <main>
      <header className="masthead">
        <div>
          <h1>shotwright</h1>
          <p className="muted">
            Upload screenshots, get store-ready images. Everything runs in your browser.
          </p>
        </div>
        <nav>
          <button
            type="button"
            className={tab === "build" ? "active" : ""}
            onClick={() => go("build")}
          >
            Build a set
          </button>
          <button
            type="button"
            className={tab === "check" ? "active" : ""}
            onClick={() => go("check")}
          >
            Check sizes
          </button>
        </nav>
      </header>

      {tab === "build" ? <SetBuilder /> : <ValidatorScreen />}

      <footer className="muted small">
        Store sizes verified November 2026 — see <code>docs/03-store-specs.md</code>. Images
        never leave this device.
      </footer>
    </main>
  );
}
