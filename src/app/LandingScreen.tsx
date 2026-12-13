/**
 * The landing page — shotneo's front door.
 *
 * Everything below is static: pre-rendered template images in /landing (made by
 * scripts/make-landing-assets.ts), no canvas work and no network calls, so first
 * paint is instant and the page reads correctly even before/without JavaScript
 * doing anything clever. Clicking a template tile remembers the choice and the
 * builder opens with it preselected.
 */

interface LandingScreenProps {
  onBuild: () => void;
}

interface FeaturedTemplate {
  id: string;
  name: string;
  family: string;
}

const FEATURED: FeaturedTemplate[] = [
  { id: "minimal-01", name: "Air", family: "minimal" },
  { id: "editorial-01", name: "Editorial", family: "editorial" },
  { id: "bold-01", name: "Bold", family: "bold" },
  { id: "bubble-01", name: "Bubble", family: "playful" },
  { id: "signal-01", name: "Signal", family: "dark" },
];

const PRESELECT_KEY = "shotneo.template.preselect";

const SIZES = ["iPhone 1320×2868", "iPhone 1179×2556", "Android 1080×1920", "Feature graphic 1024×500"];

function preselectAndBuild(id: string, onBuild: () => void) {
  try {
    window.localStorage.setItem(PRESELECT_KEY, id);
  } catch {
    /* storage blocked: builder will use the taste default */
  }
  onBuild();
}

const FAQ: Array<[string, string]> = [
  [
    "Which sizes do I get?",
    "iPhone 1320×2868 and 1179×2556 for the App Store, Android phone 1080×1920 plus the 1024×500 feature graphic for Google Play — exact pixels, no alpha channel, in one ZIP with a README that says which folder goes in which console slot. The size checker also validates the full current Apple table (landscape, every iPhone/iPad class, iPhone Duo) and Play's constraints.",
  ],
  [
    "Is it really free?",
    "Yes. There is no account needed, no watermark and no export limit. Rendering happens on your device, so there is no server cost to pass on to you.",
  ],
  [
    "Are my screenshots uploaded anywhere?",
    "No. Your images are decoded and rendered in this browser tab and never leave it. If you use the optional AI headline button in dev builds, only text summaries are sent — never images.",
  ],
  [
    "Does it work for iPad, tablets or Mac?",
    "The checker validates those sizes today. The builder currently exports iPhone and Android phone sets; iPad, tablet and desktop export profiles are next on the roadmap.",
  ],
  [
    "How do I publish the result?",
    "Download the ZIP, then upload each size folder into the matching slot in App Store Connect or Play Console — the README.txt inside the ZIP names the exact screen for every folder.",
  ],
];

export default function LandingScreen({ onBuild }: LandingScreenProps) {
  return (
    <section className="landing">
      <div className="landing-inner">
        <div className="landing-hero">
          <span className="badge">Free · no account · client-side</span>
          <h1>shotneo</h1>
          <p className="landing-sub">App Store &amp; Google Play screenshot generator</p>
          <p className="landing-lede">
            Turn raw app screenshots into upload-ready App Store and Google Play images —
            entirely in your browser.
          </p>

          <ul className="size-chips" aria-label="Export sizes">
            {SIZES.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>

          <figure className="landing-beforeafter">
            <div className="landing-ba-item">
              <img src="/landing/before.png" alt="A raw app screenshot before styling" loading="eager" />
              <figcaption>Raw screenshot</figcaption>
            </div>
            <span className="landing-ba-arrow" aria-hidden="true">
              →
            </span>
            <div className="landing-ba-item">
              <img src="/landing/minimal-01.png" alt="The same screenshot styled as a store-ready listing image" loading="eager" />
              <figcaption>Store-ready, exact pixels</figcaption>
            </div>
          </figure>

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
            Pick a look — it opens in the builder preselected. Every output is rendered
            locally at the exact size the store expects.
          </p>
          <div className="landing-tiles">
            {FEATURED.map((item) => (
              <a
                key={item.id}
                href="#/build"
                onClick={() => preselectAndBuild(item.id, onBuild)}
                className="landing-tile has-preview"
                title={`${item.name} — open in the builder`}
              >
                <img
                  src={`/landing/${item.id}.png`}
                  alt={`Preview of the ${item.name} template`}
                  loading="lazy"
                  decoding="async"
                />
                <span className="tile-name">{item.name}</span>
                <span className="tile-family muted small">{item.family}</span>
              </a>
            ))}
          </div>

          <div className="landing-faq">
            <h2>Questions</h2>
            {FAQ.map(([q, a]) => (
              <details key={q} className="landing-faq-item">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
