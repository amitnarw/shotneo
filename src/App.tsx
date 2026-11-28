import { useState } from "react";
import RenderPreview from "./app/RenderPreview";
import ValidatorScreen from "./app/ValidatorScreen";

type Tab = "render" | "check";

export default function App() {
  const [tab, setTab] = useState<Tab>("render");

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
            className={tab === "render" ? "active" : ""}
            onClick={() => setTab("render")}
          >
            Render
          </button>
          <button
            type="button"
            className={tab === "check" ? "active" : ""}
            onClick={() => setTab("check")}
          >
            Check sizes
          </button>
        </nav>
      </header>

      {tab === "render" ? <RenderPreview /> : <ValidatorScreen />}

      <footer className="muted small">
        Store sizes verified November 2026 — see <code>docs/03-store-specs.md</code>. Images
        never leave this device.
      </footer>
    </main>
  );
}
