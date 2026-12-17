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
        <article className="panel legal mx-auto mb-6 max-w-[760px] rounded-[10px] border border-edge p-4 leading-[1.65] [&_h2]:mt-0">
          <h2>Something went wrong</h2>
          <p>
            Shotneo hit an unexpected error. Your screenshots were only ever in this tab,
            so nothing was lost on a server — reloading will start clean.
          </p>
          <p>
            <button
              type="button"
              className="button primary inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-brand bg-brand px-[18px] py-[11px] text-[15px] font-semibold text-accent-ink"
              onClick={() => window.location.reload()}
            >
              Reload Shotneo
            </button>
          </p>
          <p className="text-[13px] text-muted">
            Still happening? Email <a href="mailto:hello@shotneo.com" className="underline">hello@shotneo.com</a> with
            what you were doing (no screenshots needed — they never leave your device).
          </p>
        </article>
      </main>
    );
  }
}
