import { Component } from "react";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/** Last-resort catch so a render crash shows a recoverable page, not a blank tab. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    // No reporting endpoint by design (no-storage launch): log locally only.
    console.error("shotneo: unhandled UI error", error);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main>
        <article className="panel legal">
          <h2>Something went wrong</h2>
          <p>
            Shotneo hit an unexpected error. Your screenshots were only ever in this tab,
            so nothing was lost on a server — reloading will start clean.
          </p>
          <p>
            <button type="button" className="button primary" onClick={() => window.location.reload()}>
              Reload Shotneo
            </button>
          </p>
          <p className="muted small">
            Still happening? Email <a href="mailto:hello@shotneo.com">hello@shotneo.com</a> with
            what you were doing (no screenshots needed — they never leave your device).
          </p>
        </article>
      </main>
    );
  }
}
