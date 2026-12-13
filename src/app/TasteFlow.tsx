import { useEffect, useRef, useState } from "react";
import { ensureFonts } from "../core/render/fonts";
import { previewTarget, renderOne } from "../core/render/set";
import type { RenderTarget } from "../core/render/set";
import {
  chooseNeither,
  chooseSurprise,
  currentRound,
  pickCard,
  startSession,
} from "../core/taste";
import type { TasteSession } from "../core/taste";
import type { TasteVector } from "../core/schema/taste";
import type { Profile } from "../core/schema/template";
import { TEMPLATES, getTemplate } from "../core/templates/registry";

/** Cards are judged at roughly store-thumbnail size, never full resolution. */
const PREVIEW_WIDTH = 300;
const CARD_TARGET: RenderTarget = {
  id: "taste-card",
  label: "Card",
  width: 1320,
  height: 2868,
  profile: "ios",
};

interface TasteFlowProps {
  screenshot: HTMLCanvasElement;
  headline: string;
  palette: string[];
  seed: number;
  profile: Profile;
  initial?: TasteVector | null;
  onApply: (vector: TasteVector) => void;
  onClose: () => void;
}

/**
 * Four rounds of "pick one of three" using the user's own screenshot.
 *
 * Each card is a real render, not a swatch, because the question ("which look?")
 * is unanswerable from a colour chip — the reason competitors' empty template
 * galleries feel abstract.
 */
export default function TasteFlow({
  screenshot,
  headline,
  palette,
  seed,
  profile,
  initial,
  onApply,
  onClose,
}: TasteFlowProps) {
  const [session, setSession] = useState<TasteSession>(() =>
    startSession({
      templates: TEMPLATES,
      palette,
      profile,
      ...(initial ? { vector: initial } : {}),
    }),
  );
  const [images, setImages] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const committed = useRef<string[]>([]);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<Element | null>(null);
  // Escape closes via the latest onClose, not the prop captured on mount.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Dialog behaviour: focus in on open, keep Tab inside, Escape closes, and
  // focus goes back to the button that opened it.
  useEffect(() => {
    openerRef.current = document.activeElement;
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          "button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])",
        ),
      ).filter((el) => el.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0] as HTMLElement;
      const last = focusable[focusable.length - 1] as HTMLElement;
      if (!root.contains(document.activeElement)) {
        // Focus fell out (e.g. the focused card became disabled while busy):
        // pull Tab back inside instead of letting it escape the dialog.
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (openerRef.current instanceof HTMLElement && openerRef.current.isConnected) {
        openerRef.current.focus();
      }
    };
    // Mount-only: the opener is captured once; onClose is read via onCloseRef.
  }, []);

  const round = currentRound(session);
  const cards = round?.cards ?? [];
  const cardsKey = cards.map((c) => c.id).join("|");

  useEffect(() => {
    if (!round || round.cards.length === 0) return;

    let cancelled = false;
    const created: string[] = [];

    void (async () => {
      setBusy(true);
      setError(null);
      try {
        await ensureFonts("inter-instrument");
        const next: Record<string, string> = {};
        for (const card of round.cards) {
          if (cancelled) return;
          const blob = await renderOne({
            template: getTemplate(card.templateId),
            headline,
            subhead: null,
            screenshot,
            target: previewTarget(CARD_TARGET, PREVIEW_WIDTH),
            palette,
            seed,
          });
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          created.push(url);
          next[card.id] = url;
        }
        if (cancelled) return;
        for (const url of committed.current) URL.revokeObjectURL(url);
        committed.current = created;
        setImages(next);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();

    return () => {
      cancelled = true;
      for (const url of created) {
        if (!committed.current.includes(url)) URL.revokeObjectURL(url);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardsKey, session.index]);

  useEffect(
    () => () => {
      for (const url of committed.current) URL.revokeObjectURL(url);
    },
    [],
  );

  const chosenTemplateId = session.picks[session.picks.length - 1]?.split(":")[1];
  const chosenUrl = session.picks.length > 0 ? images[session.picks[session.picks.length - 1] ?? ""] : undefined;

  function restart() {
    setSession(
      startSession({
        templates: TEMPLATES,
        palette,
        profile,
        ...(initial ? { vector: initial } : {}),
      }),
    );
  }

  return (
    <div className="taste-backdrop" role="presentation" onClick={onClose}>
      <div
        ref={dialogRef}
        className="taste-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Tune the look"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="taste-head">
          <div>
            <h2>{session.done ? "Your look" : (round?.question ?? "Tune the look")}</h2>
            <p className="muted small">
              {session.done
                ? "Every screenshot in the set will use this style."
                : (round?.hint ?? "Pick the one that fits your app.")}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="link"
            onClick={onClose}
            aria-label="Close"
            // `.link` is a small text button (<44px); no existing utility class
            // gives the Close button a 44px target, so set it inline here.
            // TODO(styles): fold into `.taste-head .link` in styles.css.
            style={{ minHeight: 44 }}
          >
            Close
          </button>
        </header>

        <div className="taste-progress" aria-hidden="true">
          {session.rounds.map((r, index) => (
            <span
              key={r.axis}
              className={
                index < session.index ? "done" : index === session.index ? "current" : ""
              }
            />
          ))}
        </div>

        {error && <p className="error small">{error}</p>}

        {session.done ? (
          <div className="taste-done">
            {chosenUrl ? (
              <img
                className="taste-summary"
                src={chosenUrl}
                alt={`Preview of the chosen ${chosenTemplateId ?? ""} style`}
              />
            ) : null}
            <div className="taste-done-body">
              <dl className="taste-facts">
                <div>
                  <dt>Style</dt>
                  <dd>{session.vector.styleFamily}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{session.vector.devicePresentation}</dd>
                </div>
                <div>
                  <dt>Background</dt>
                  <dd>{session.vector.background}</dd>
                </div>
                <div>
                  <dt>Copy tone</dt>
                  <dd>{session.vector.tone}</dd>
                </div>
              </dl>
              <div className="row">
                <button type="button" className="primary" onClick={() => onApply(session.vector)}>
                  Use this look
                </button>
                <button type="button" className="link" onClick={restart}>
                  Start over
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="taste-cards">
              {cards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  className="taste-card"
                  onClick={() => setSession(pickCard(session, card.id))}
                  disabled={busy || !images[card.id]}
                >
                  <span className="taste-shot">
                    {images[card.id] ? (
                      <img src={images[card.id]} alt={`${card.label}: ${card.caption}`} />
                    ) : (
                      <span className="taste-skeleton" />
                    )}
                  </span>
                  <strong>{card.label}</strong>
                  <span className="muted small">{card.caption}</span>
                </button>
              ))}
            </div>

            <footer className="taste-foot">
              <button
                type="button"
                onClick={() => setSession(chooseNeither(session))}
                disabled={busy}
              >
                Neither
              </button>
              <button
                type="button"
                onClick={() => setSession(chooseSurprise(session))}
                disabled={busy}
              >
                Surprise me
              </button>
              <span className="muted small">
                Round {Math.min(session.index + 1, session.rounds.length)} of{" "}
                {session.rounds.length}
              </span>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
