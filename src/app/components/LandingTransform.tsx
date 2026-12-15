/**
 * Raw → Play Store conveyor band — between the icon rail and the templates
 * showcase, rebuilt to the owner-supplied reference: a full-bleed black
 * field in both themes, light-weight headline, small outlined pill, and a
 * curved fan of portrait cards around a lime beam.
 *
 * Seven matched pairs (public/landing/transform, made by
 * `scripts/make-landing-assets.ts --transform`): each card carries a raw
 * phone screenshot and the finished Play render built from that same
 * screen. The line glides one place to the right every cycle; the card
 * crossing the centre beam crossfades raw → finished, then keeps moving
 * right in full colour. The card that leaves on the right re-enters on
 * the left as a fresh raw screenshot. Pauses off-screen and on
 * hover/focus; static (no timers) under reduced motion or without JS.
 */

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";

export interface TransformPair {
  id: string;
  rawSrc: string;
  playSrc: string;
  rawAlt: string;
  playAlt: string;
}

/** Initial left→right order. Slots 0–2 render raw, slots 3–6 finished;
 *  the conveyor rotates this order, so every pair takes its turn raw
 *  (entering left) and finished (leaving right). */
export const TRANSFORM_PAIRS: TransformPair[] = [
  {
    id: "dark-01",
    rawSrc: "/landing/transform/raw-budget.webp",
    playSrc: "/landing/transform/play-dark-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Budget screen: June spending by category.",
    playAlt: "Finished Google Play screenshot: dark template with the headline “Money, made clear” over the Budget screen.",
  },
  {
    id: "editorial-01",
    rawSrc: "/landing/transform/raw-card.webp",
    playSrc: "/landing/transform/play-editorial-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Card screen: available balance and card settings.",
    playAlt: "Finished Google Play screenshot: cream editorial template with the headline “Your money, front and centre” over the Card screen.",
  },
  {
    id: "tint-01",
    rawSrc: "/landing/transform/raw-goals.webp",
    playSrc: "/landing/transform/play-tint-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Goals screen: $1,240 saved of $2,000 for a Trip to Kyoto.",
    playAlt: "Finished Google Play screenshot: green template with the headline “Every dollar, accounted for” over the Goals screen.",
  },
  {
    id: "bold-01",
    rawSrc: "/landing/transform/raw-today.webp",
    playSrc: "/landing/transform/play-bold-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar home screen: total balance and recent activity.",
    playAlt: "Finished Google Play screenshot: teal template with the headline “Spend less, save more” over the home screen.",
  },
  {
    id: "signal-01",
    rawSrc: "/landing/transform/raw-insights.webp",
    playSrc: "/landing/transform/play-signal-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Insights screen: $2,184 spent in June.",
    playAlt: "Finished Google Play screenshot: blue template with the headline “Your whole wallet, in one view.” over the Insights screen.",
  },
  {
    id: "pop-01",
    rawSrc: "/landing/transform/raw-profile.webp",
    playSrc: "/landing/transform/play-pop-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Account screen for Alex Morgan.",
    playAlt: "Finished Google Play screenshot: violet template with the headline “Every spend, sorted.” over the Account screen.",
  },
  {
    id: "bubble-01",
    rawSrc: "/landing/transform/raw-activity.webp",
    playSrc: "/landing/transform/play-bubble-01.webp",
    rawAlt: "Raw phone screenshot of the Northstar Activity screen: $486.20 spent this week.",
    playAlt: "Finished Google Play screenshot: pink template with the headline “Goals you will actually hit” over the Activity screen.",
  },
];

const TRANSFORM_FEATURES: Array<[string, string]> = [
  [
    "Raw shots in",
    "Use the screen you already captured on your phone — no design skills needed.",
  ],
  [
    "Store design, applied",
    "Headline, backdrop and device frame from the template you pick.",
  ],
  [
    "Sized for Google Play",
    "1080 × 1920 opaque PNG, ready to upload alongside the iPhone sizes.",
  ],
];

/** Slots at and right of centre render the finished image. */
const CENTRE_SLOT = 3;
/** Cycle timings (ms): glide one slot, fade the wrapped card in, hold. */
const MOVE_MS = 1150;
const ENTER_MS = 550;
const HOLD_MS = 1500;

type Phase = "hold" | "move" | "enter";

export default function LandingTransform() {
  const bandRef = useRef<HTMLElement | null>(null);
  const pausedRef = useRef(false);
  const visibleRef = useRef(false);
  const [order, setOrder] = useState<string[]>(() => TRANSFORM_PAIRS.map((p) => p.id));
  const [phase, setPhase] = useState<Phase>("hold");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);

  useEffect(() => {
    pausedRef.current = hoverPaused;
  }, [hoverPaused]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReducedMotion(true);
      return;
    }
    const band = bandRef.current;
    if (!band) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry?.isIntersecting ?? false;
      },
      { threshold: 0.05 },
    );
    observer.observe(band);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let cancelled = false;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    // Wait out a duration, but freeze the clock while the band is
    // off-screen or hovered so a paused glide resumes mid-step cleanly.
    const waitActive = async (ms: number) => {
      let remaining = ms;
      while (remaining > 0) {
        if (cancelled) return false;
        if (!pausedRef.current && visibleRef.current && !document.hidden) {
          await sleep(50);
          remaining -= 50;
        } else {
          await sleep(150);
        }
      }
      return true;
    };
    void (async () => {
      while (!cancelled) {
        if (!(await waitActive(HOLD_MS))) break;
        setOrder((prev) => [...prev.slice(-1), ...prev.slice(0, -1)]);
        setPhase("move");
        if (!(await waitActive(MOVE_MS))) break;
        setPhase("enter");
        if (!(await waitActive(ENTER_MS))) break;
        setPhase("hold");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reducedMotion]);

  const wrappingId = phase === "hold" ? null : order[0];

  return (
    <section
      ref={bandRef}
      className="transform-band"
      id="raw-to-play"
      aria-labelledby="transform-heading"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={() => setHoverPaused(false)}
    >
      <div className="transform-inner">
        <div className="transform-head">
          <h2 className="transform-title" id="transform-heading" data-reveal>
            <span>From raw screenshots</span>
            <span>
              to <em>Play Store</em> ready.
            </span>
          </h2>
          <p className="transform-sub" data-reveal>
            Drop in the screen you already took on your phone. Shotneo adds the headline,
            backdrop and frame, then exports at 1080 × 1920 — ready for Google Play.
          </p>
          <Link to="/build" className="transform-cta" data-reveal>
            Make Play screenshots
            <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>

        <div className="transform-stage" data-reveal>
          <div className="transform-glow" aria-hidden="true" />
          <div className="transform-fan" role="list" aria-label="Raw phone screenshots becoming finished Google Play screenshots">
            {TRANSFORM_PAIRS.map((pair) => {
              const slot = order.indexOf(pair.id);
              const isPlay = slot >= CENTRE_SLOT;
              const isWrapping = pair.id === wrappingId;
              return (
                <figure
                  key={pair.id}
                  role="listitem"
                  aria-hidden={isWrapping ? true : undefined}
                  className={[
                    "t-card",
                    `t-slot-${slot}`,
                    isPlay ? "is-play" : "is-raw",
                    isWrapping && phase === "move" ? "t-card--wrap" : "",
                    isWrapping && phase === "enter" ? "t-card--enter" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <img
                    className="t-img t-img--raw"
                    src={pair.rawSrc}
                    width={540}
                    height={1170}
                    alt={isPlay ? "" : pair.rawAlt}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                  <img
                    className="t-img t-img--play"
                    src={pair.playSrc}
                    width={540}
                    height={960}
                    alt={isPlay ? pair.playAlt : ""}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                </figure>
              );
            })}
          </div>
          <div className="transform-beam" aria-hidden="true" />
        </div>

        <div className="transform-features" data-reveal-group>
          {TRANSFORM_FEATURES.map(([title, body]) => (
            <div className="transform-feature" key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
