/**
 * Templates showcase — the landing page's second section.
 *
 * One composition modelled on the owner-supplied reference: centred serif
 * headline and subcopy, then a bottom-aligned five-column mosaic of
 * "folder tab" cards sharing one bottom line. The pill actions overlay the
 * top of the mosaic, centred in the gap between the two tall outer cards,
 * exactly as in the reference (the tall cards start at the button row).
 *
 * No images anywhere in the mosaic: the green stat card uses SVG chevrons,
 * the Air card is abstract phone/layout shapes, the Masthead card is a
 * type-specimen "Aa" with store-size data rows, and the lime card fans
 * abstract sheets over wave ribbons. Cards link to the builder or to the
 * sizes / FAQ sections.
 */

import { ArrowDown, ArrowUpRight, Heart, ShieldCheck } from "lucide-react";
import { Link } from "react-router";

/** Shown as the big stat on the green card. Keep in sync with
 *  TEMPLATES.length in src/core/templates/registry.ts — a landing test
 *  pins the two together so the count cannot drift. */
export const SHOWCASE_TEMPLATE_COUNT = 22;

/** Abstract phone/layout shapes for the Air (clean) card. Pure SVG. */
function CleanArt() {
  return (
    <svg
      className="showcase-clean-art"
      viewBox="0 0 245 320"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <circle cx="208" cy="26" r="88" fill="rgba(216,243,106,0.13)" />
      <circle cx="24" cy="242" r="72" fill="rgba(213,222,217,0.08)" />
      {/* Ghost phone behind, tilted right. */}
      <g transform="rotate(-9 172 168)" opacity="0.8">
        <rect x="124" y="76" width="100" height="184" rx="18" fill="#1d241e" stroke="rgba(255,255,255,0.20)" strokeWidth="2" />
        <rect x="138" y="96" width="72" height="13" rx="6.5" fill="rgba(216,243,106,0.45)" />
        <rect x="138" y="120" width="52" height="8" rx="4" fill="rgba(255,255,255,0.28)" />
        <rect x="138" y="136" width="64" height="8" rx="4" fill="rgba(255,255,255,0.16)" />
        <rect x="138" y="164" width="72" height="46" rx="10" fill="rgba(255,255,255,0.07)" />
        <circle cx="152" cy="230" r="8" fill="rgba(255,255,255,0.20)" />
        <rect x="168" y="224" width="42" height="12" rx="6" fill="rgba(255,255,255,0.12)" />
      </g>
      {/* Main phone. */}
      <g transform="rotate(-3 104 162)">
        <rect x="38" y="54" width="130" height="198" rx="20" fill="#131816" stroke="rgba(255,255,255,0.30)" strokeWidth="2" />
        <circle cx="60" cy="82" r="10" fill="#d8f36a" />
        <rect x="78" y="74" width="58" height="9" rx="4.5" fill="rgba(255,255,255,0.80)" />
        <rect x="78" y="90" width="38" height="7" rx="3.5" fill="rgba(255,255,255,0.38)" />
        <rect x="56" y="116" width="94" height="10" rx="5" fill="rgba(255,255,255,0.16)" />
        <rect x="56" y="134" width="70" height="10" rx="5" fill="rgba(255,255,255,0.12)" />
        <rect x="56" y="146" width="94" height="52" rx="12" fill="rgba(216,243,106,0.12)" stroke="rgba(216,243,106,0.25)" />
        <polyline
          points="66,188 86,174 104,182 124,162 142,170"
          fill="none"
          stroke="#d8f36a"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="142" cy="170" r="4" fill="#d8f36a" />
        <rect x="56" y="214" width="94" height="17" rx="8.5" fill="rgba(255,255,255,0.10)" />
      </g>
      {/* Sparkle accents. */}
      <path d="M196 120 v14 M189 127 h14" stroke="#d8f36a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Abstract fanned sheets for the lime card. Pure SVG, no previews. */
function SheetFan() {
  // Draw order: outer sheets first so the middle pair sits on top.
  const sheets = [
    { angle: -16, fill: "#fff6df", detail: "rgba(14,61,45,0.20)", accent: "rgba(110,165,35,0.38)" },
    { angle: 16, fill: "#fdfaf0", detail: "rgba(23,48,15,0.18)", accent: "rgba(110,165,35,0.42)" },
    { angle: -4.5, fill: "#0e3d2d", detail: "rgba(245,239,228,0.28)", accent: "rgba(216,243,106,0.55)" },
    { angle: 4.5, fill: "#d5ded9", detail: "rgba(27,29,24,0.20)", accent: "rgba(14,61,45,0.30)" },
  ];
  return (
    <svg className="showcase-sheet-fan" viewBox="0 0 220 224" aria-hidden="true">
      {sheets.map((sheet) => (
        <g key={sheet.angle} transform={`rotate(${sheet.angle} 110 214)`}>
          <rect
            x="64"
            y="46"
            width="92"
            height="168"
            rx="14"
            fill={sheet.fill}
            stroke="rgba(23,48,15,0.16)"
            strokeWidth="2"
          />
          <circle cx="110" cy="94" r="19" fill={sheet.accent} />
          <rect x="80" y="128" width="60" height="9" rx="4.5" fill={sheet.detail} />
          <rect x="88" y="145" width="44" height="9" rx="4.5" fill={sheet.detail} opacity="0.7" />
          <rect x="84" y="172" width="52" height="22" rx="11" fill={sheet.detail} opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}

export default function LandingShowcase() {
  return (
    <section className="showcase" id="templates" aria-labelledby="showcase-heading">
      <div className="showcase-head">
        <h2 className="showcase-title" id="showcase-heading" data-reveal>
          Pick a template.
        </h2>
        <p className="showcase-sub" data-reveal>
          Drop in your screenshots. Download the ZIP.
        </p>
      </div>

      {/* One stage: the actions overlay the top of the mosaic, centred in
          the gap between the tall outer cards (reference composition).
          On narrow screens the anchor unpins and actions sit above the
          horizontally scrolling track. */}
      <div className="showcase-stage">
        <div className="showcase-actions-anchor">
          <div className="showcase-actions" data-reveal>
            <Link to="/build" className="showcase-btn showcase-btn-primary">
              Make screenshots
            </Link>
            <a href="#how-it-works" className="showcase-btn showcase-btn-secondary">
              <ArrowDown size={15} strokeWidth={2.4} aria-hidden="true" />
              How it works
            </a>
          </div>
        </div>

        <div className="showcase-track" data-reveal-group>
          {/* Column 1 — stat card over the privacy card. */}
          <div className="showcase-col">
            <Link
              to="/build"
              className="showcase-card showcase-card-stat tab-left-tall"
              title="Browse templates in the builder"
            >
              <svg className="showcase-chevron" viewBox="0 0 220 120" aria-hidden="true">
                <path d="M-10 78 L45 40 L100 78 L155 40 L210 78 L265 40" />
                <path d="M-10 52 L45 14 L100 52 L155 14 L210 52 L265 14" opacity="0.6" />
                <path d="M-10 104 L45 66 L100 104 L155 66 L210 104 L265 66" opacity="0.35" />
              </svg>
              <span className="showcase-stat">{SHOWCASE_TEMPLATE_COUNT}</span>
              <span className="showcase-stat-copy">
                templates for every kind of app — clean, bold, editorial and playful.
              </span>
              <span className="showcase-cta-bar showcase-cta-bar-on-green">
                <span>Browse templates</span>
                <span className="showcase-arrow showcase-arrow-lime" aria-hidden="true">
                  <ArrowUpRight size={17} strokeWidth={2.4} />
                </span>
              </span>
            </Link>
            <div className="showcase-card showcase-card-short showcase-card-short-left">
              <ShieldCheck className="showcase-short-icon" size={32} strokeWidth={1.7} aria-hidden="true" />
              <span className="showcase-short-text">
                <span>Nothing leaves</span>
                <span>this tab.</span>
              </span>
            </div>
          </div>

          {/* Column 2 — Air: abstract layout shapes, no image. */}
          <div className="showcase-col">
            <Link
              to="/build"
              className="showcase-card showcase-card-clean tab-left-photo"
              title="Open the builder"
            >
              <CleanArt />
              <span className="showcase-card-shade" aria-hidden="true" />
              <span className="showcase-card-label">In the builder</span>
              <span className="showcase-card-title">
                <span>Add your shots.</span>
              </span>
            </Link>
          </div>

          {/* Column 3 — the ZIP, bottom-aligned. */}
          <div className="showcase-col">
            <a href="#sizes" className="showcase-card showcase-card-center">
              <span className="showcase-center-title">
                <span>All store sizes</span>
                <span>in one ZIP</span>
              </span>
              <span className="showcase-cta-bar showcase-cta-bar-on-sage">
                <span>See included sizes</span>
                <span className="showcase-arrow showcase-arrow-black" aria-hidden="true">
                  <ArrowUpRight size={17} strokeWidth={2.4} />
                </span>
              </span>
            </a>
          </div>

          {/* Column 4 — Masthead: type specimen + size data, no image. */}
          <div className="showcase-col">
            <Link
              to="/build"
              className="showcase-card showcase-card-data tab-left-photo"
              title="Masthead — open the builder"
            >
              <span className="showcase-card-shade" aria-hidden="true" />
              <span className="showcase-card-label">Template · Masthead</span>
              <span className="showcase-aa" aria-hidden="true">
                A<em>a</em>
              </span>
              <span className="showcase-spec-rows" aria-hidden="true">
                <span>
                  <b>iPhone</b>
                  <i>1179×2556</i>
                </span>
                <span>
                  <b>Android</b>
                  <i>1080×1920</i>
                </span>
                <span>
                  <b>Play</b>
                  <i>1024×500</i>
                </span>
              </span>
              <span className="showcase-card-title">
                <span>Big headlines that</span>
                <span>make your app</span>
                <span>stand out.</span>
              </span>
            </Link>
          </div>

          {/* Column 5 — abstract sheet fan over the help card. */}
          <div className="showcase-col">
            <a
              href="#good-to-know"
              className="showcase-card showcase-card-fan tab-right-lime"
              title="Free forever — see what's included"
            >
              <svg
                className="showcase-waves"
                viewBox="0 0 245 350"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M0 66 C70 40 150 92 245 58 L245 96 C150 130 70 78 0 104 Z" fill="rgba(110,165,35,0.30)" />
                <path d="M0 128 C70 102 150 154 245 120 L245 158 C150 192 70 140 0 166 Z" fill="rgba(110,165,35,0.24)" />
                <path d="M0 196 C70 170 150 222 245 188 L245 226 C150 260 70 208 0 234 Z" fill="rgba(255,255,255,0.28)" />
                <path d="M0 268 C70 242 150 294 245 260 L245 298 C150 332 70 280 0 306 Z" fill="rgba(110,165,35,0.20)" />
              </svg>
              <span className="showcase-lime-title">Free forever.</span>
              <SheetFan />
              <span className="showcase-cta-bar showcase-cta-bar-on-lime">
                <span>See what's included</span>
                <span className="showcase-arrow showcase-arrow-black-lime" aria-hidden="true">
                  <ArrowUpRight size={17} strokeWidth={2.4} />
                </span>
              </span>
            </a>
            <a href="#faq" className="showcase-card showcase-card-short showcase-card-short-right">
              <Heart className="showcase-short-icon showcase-short-heart" size={30} strokeWidth={1.8} aria-hidden="true" />
              <span className="showcase-short-text">
                <span>Help when you</span>
                <span>need it.</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
