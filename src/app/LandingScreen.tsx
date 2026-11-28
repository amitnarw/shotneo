/**
 * The landing page — shotwright's front door.
 *
 * No signup language, no network calls, nothing leaves the device. The template
 * strip renders real template outputs through the app's own renderer
 * (client-side only); everything else is static copy.
 */

import { useEffect, useState } from "react";
import { renderOne, previewTarget } from "../core/render/set";
import { getTemplate } from "../core/templates/registry";
import { sampleScreens } from "./sample";

interface LandingScreenProps {
  onBuild: () => void;
}

const PALETTE = ["#101016", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const SEED = 11;

/** A small preview target: 340×~737 at iOS aspect. */
const PREVIEW_TARGET = {
  id: "preview",
  label: "",
  width: 1320,
  height: 2868,
  profile: "ios" as const,
};

interface FeaturedTemplate {
  id: string;
  name: string;
  family: string;
  headline: string;
  subhead: string;
}

const FEATURED: FeaturedTemplate[] = [
  {
    id: "minimal-01",
    name: "Air",
    family: "minimal",
    headline: "Your next update",
    subhead: "Habits that actually stick.",
  },
  {
    id: "editorial-01",
    name: "Editorial",
    family: "editorial",
    headline: "The big redesign",
    subhead: "Faster, simpler, everything in its place.",
  },
  {
    id: "bold-01",
    name: "Bold",
    family: "bold",
    headline: "Launch week",
    subhead: "Meet the new version of your app.",
  },
  {
    id: "bubble-01",
    name: "Bubble",
    family: "playful",
    headline: "Level up",
    subhead: "New badges, new streaks, new you.",
  },
  {
    id: "signal-01",
    name: "Signal",
    family: "dark",
    headline: "Insights",
    subhead: "+38% completion versus last month.",
  },
];

export default function LandingScreen({ onBuild }: LandingScreenProps) {
  const [previews, setPreviews] = useState<Record<string, string>>({});

  // Render real template outputs, client-side, at thumbnail size. No network.
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    let urls: string[] = [];
    const screenshot = sampleScreens()[0];
    if (!screenshot) return undefined;
    const target = previewTarget(PREVIEW_TARGET, 340);

    (async () => {
      const next: Record<string, string> = {};
      for (const item of FEATURED) {
        const template = getTemplate(item.id);
        try {
          const blob = await renderOne({
            template,
            headline: item.headline,
            subhead: item.subhead,
            screenshot,
            target,
            palette: PALETTE,
            seed: SEED,
            style: null,
            colour: null,
            captions: [],
          });
          const url = URL.createObjectURL(blob);
          urls.push(url);
          next[item.id] = url;
        } catch {
          // Leave the slot empty; the tile still shows the template name.
        }
      }
      setPreviews(next);
    })();

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  return (
    <section className="landing">
      <div className="landing-inner">
        <div className="landing-hero">
          <span className="badge">Free · no account · client-side</span>
          <h1>shotwright</h1>
          <p className="landing-lede">
            Turn raw app screenshots into upload-ready App Store and Google Play
            images — entirely in your browser.
          </p>

          <ol className="steps">
            <li>
              <span className="step-number">01</span>
              <div>
                <h3>Upload</h3>
                <p>Drop your screenshots in. They are decoded in this tab, never uploaded.</p>
              </div>
            </li>
            <li>
              <span className="step-number">02</span>
              <div>
                <h3>Review</h3>
                <p>Pick a template, check every store size, fix anything that would be rejected.</p>
              </div>
            </li>
            <li>
              <span className="step-number">03</span>
              <div>
                <h3>Download</h3>
                <p>Export a ZIP of store-ready PNGs at the exact sizes the stores expect.</p>
              </div>
            </li>
          </ol>

          <div className="landing-actions">
            <a href="#/build" onClick={() => onBuild()} className="button primary">
              Build a set
            </a>
            <a href="#/validate" className="button">
              Check my sizes
            </a>
          </div>

          <p className="landing-safe">
            Nothing leaves your device. Screenshots are rendered in this tab and
            never leave it — no account, no upload, no tracking.
          </p>
        </div>

        <div className="landing-strip">
          <h2>Templates</h2>
          <p className="muted">
            Pick a look; every output is rendered locally at the exact size the
            store expects.
          </p>
          <div className="landing-tiles">
            {FEATURED.map((item) => {
              const src = previews[item.id];
              return (
                <a
                  key={item.id}
                  href="#/build"
                  onClick={() => onBuild()}
                  className={`landing-tile ${src ? "has-preview" : ""}`}
                  title={item.name}
                >
                  {src ? (
                    <img src={src} alt={`Preview of the ${item.name} template`} decoding="async" />
                  ) : (
                    <div className="landing-tile-placeholder">
                      <span className="badge small">{item.family}</span>
                      <strong>{item.name}</strong>
                    </div>
                  )}
                  <span className="tile-name">{item.name}</span>
                  <span className="tile-family muted small">{item.family}</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
