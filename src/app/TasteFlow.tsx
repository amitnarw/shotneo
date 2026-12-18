import { ArrowUpRight } from "lucide-react";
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
import { MUTED_SMALL } from "./components/ui";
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
    <div className="taste-backdrop fixed inset-0 z-20 grid place-items-center bg-[rgba(8,8,12,0.72)] p-6 [backdrop-filter:blur(6px)]" role="presentation" onClick={onClose}>
      <div
        ref={dialogRef}
        className="taste-dialog max-h-[94vh] w-[min(1020px,100%)] overflow-auto rounded-2xl border border-line bg-page px-6.5 pt-6 pb-5 shadow-[0_40px_120px_rgba(0,0,0,0.5)]"
        role="dialog"
        aria-modal="true"
        aria-label="Tune the look"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="taste-head flex items-start justify-between gap-4">
          <div>
            <h2 className="m-0 mb-1 text-[21px] tracking-[-0.015em]">{session.done ? "Your look" : (round?.question ?? "Tune the look")}</h2>
            <p className={`${MUTED_SMALL} m-0`}>
              {session.done
                ? "Every screenshot in the set will use this style."
                : (round?.hint ?? "Pick the one that fits your app.")}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="sticker-btn sticker-btn-sm"
            data-tone="paper"
            onClick={onClose}
            aria-label="Close"
          >
            Close
          </button>
        </header>

        <div className="taste-progress mt-4 mb-4.5 flex gap-1.5" aria-hidden="true">
          {session.rounds.map((r, index) => (
            <span
              key={r.axis}
              className={`h-1 flex-1 rounded-full ${
                index <= session.index
                  ? "done bg-(--sticker-yellow) shadow-[0_2px_0_var(--sticker-yellow-lip)]"
                  : "bg-line"
              }`}
            />
          ))}
        </div>

        {error && <p className="error small text-[13px] text-bad">{error}</p>}

        {session.done ? (
          <div className="taste-done grid grid-cols-[minmax(160px,260px)_minmax(0,1fr)] items-start gap-6 max-[720px]:grid-cols-1">
            {chosenUrl ? (
              <img
                className="taste-summary h-auto w-full rounded-[14px] border-[3px] border-(--sticker-yellow) shadow-[0_6px_0_var(--sticker-yellow-lip),0_14px_24px_rgba(8,6,5,0.2)] rotate-[-1.2deg]"
                src={chosenUrl}
                alt={`Preview of the chosen ${chosenTemplateId ?? ""} style`}
              />
            ) : null}
            <div className="taste-done-body flex flex-col gap-5.5 pt-1.5">
              <dl className="taste-facts m-0 grid grid-cols-2 gap-3 [&_dd]:m-0 [&_dd]:text-sm [&_dt]:m-0 [&_dt]:mb-0.5 [&_dt]:text-[11px] [&_dt]:uppercase [&_dt]:tracking-[0.06em] [&_dt]:text-muted">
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
              <div className="row flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  className="sticker-btn sticker-btn-lg"
                  data-tone="orange"
                  onClick={() => onApply(session.vector)}
                >
                  Use this look
                </button>
                <button
                  type="button"
                  className="sticker-btn sticker-btn-sm"
                  data-tone="paper"
                  onClick={restart}
                >
                  Start over
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="taste-cards grid grid-cols-3 gap-4.5 max-[720px]:grid-cols-1">
              {cards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  className="taste-card sticker-choice flex cursor-pointer flex-col gap-1 rounded-2xl p-2.5 text-left text-fg disabled:cursor-progress"
                  onClick={() => setSession(pickCard(session, card.id))}
                  disabled={busy || !images[card.id]}
                >
                  <span className="taste-shot relative block aspect-1320/2868 w-full overflow-hidden rounded-[11px] bg-[#0b0b10]">
                    {images[card.id] ? (
                      <img src={images[card.id]} alt={`${card.label}: ${card.caption}`} />
                    ) : (
                      <span className="taste-skeleton absolute inset-0 bg-[linear-gradient(110deg,#141419_30%,#1e1e26_50%,#141419_70%)] bg-size-[220%_100%] animate-[taste-shimmer_1.1s_linear_infinite]" />
                    )}
                    <span
                      className="pointer-events-none absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-lg bg-(--sticker-yellow) text-ink shadow-[0_3px_0_var(--sticker-yellow-lip)] rotate-[4deg]"
                      aria-hidden="true"
                    >
                      <ArrowUpRight size={15} strokeWidth={2.7} />
                    </span>
                  </span>
                  <strong className="mt-1.5 text-sm">{card.label}</strong>
                  <span className={`${MUTED_SMALL} text-[13px]`}>{card.caption}</span>
                </button>
              ))}
            </div>

            <footer className="taste-foot mt-4.5 flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
              <button
                type="button"
                className="sticker-btn sticker-btn-sm"
                data-tone="paper"
                onClick={() => setSession(chooseNeither(session))}
                disabled={busy}
              >
                Neither
              </button>
              <button
                type="button"
                className="sticker-btn sticker-btn-sm"
                data-tone="yellow"
                onClick={() => setSession(chooseSurprise(session))}
                disabled={busy}
              >
                Surprise me
              </button>
              <span className={`${MUTED_SMALL} ml-auto text-[13px]`}>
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
