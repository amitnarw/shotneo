/**
 * "Scaling Successful Companies" — the landing page's proof bento, rebuilt
 * pixel-faithfully from the owner-supplied reference: a five-card grid
 * (team mosaic, 100+ stat, client rail, Primer testimonial, tech rail) on a
 * pale grey-green band. Copy is verbatim from the reference. Portraits are
 * local files in public/scaling (Unsplash / randomuser.me stock, cropped to
 * the reference's poses) and brand marks in public/scaling/logos (Simple
 * Icons, CC0); the two unknown client marks are small inline SVGs. The
 * mosaics are CSS, so both themes re-skin them from the --scaling-* tokens.
 * Decorative tiles/portraits are aria-hidden; every card's meaning is in
 * real text. The section keeps id="how-it-works" so existing nav/footer
 * anchors keep working.
 */

import { Link } from "react-router";

const PORTRAITS: Array<{ src: string; className: string }> = [
  { src: "/scaling/portrait-1.webp", className: "scaling-portrait-1" },
  { src: "/scaling/portrait-2.webp", className: "scaling-portrait-2" },
  { src: "/scaling/portrait-3.webp", className: "scaling-portrait-3" },
  { src: "/scaling/portrait-4.webp", className: "scaling-portrait-4" },
];

const CLIENTS: Array<{ name: string; mark: React.ReactNode }> = [
  {
    name: "Acebuilder",
    mark: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#8580f5" />
        <path d="M12 4.5 18 19h-3.4l-1.1-2.8h-3L9.4 19H6z" fill="#ffffff" />
        <path d="M12 9.2l1.7 4.1h-3.4z" fill="#8580f5" />
      </svg>
    ),
  },
  {
    name: "Aceternity UI",
    mark: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#111111" />
        <path d="M12 4.8 18.6 19h-3.5l-1-2.4h-4.2l-1 2.4H5.4z" fill="#ffffff" />
        <path d="M12 9.6l1.8 4.3h-3.6z" fill="#111111" />
      </svg>
    ),
  },
  {
    name: "Algochurn",
    mark: (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <rect width="24" height="24" rx="6" fill="#111111" />
        <path
          d="M12 5v14M6.2 8.2l11.6 7.6M17.8 8.2L6.2 15.8"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

const TECH: Array<{ name: string; src: string }> = [
  { name: "OpenAI", src: "/scaling/logos/openai.svg" },
  { name: "Supabase", src: "/scaling/logos/supabase.svg" },
  { name: "React", src: "/scaling/logos/react.svg" },
  { name: "AWS", src: "/scaling/logos/aws.svg" },
  { name: "Firebase", src: "/scaling/logos/firebase.svg" },
];

export default function LandingScaling() {
  return (
    <section className="scaling-band" id="how-it-works" aria-labelledby="scaling-heading">
      <div className="scaling-inner">
        <h2 className="scaling-title" id="scaling-heading" data-reveal>
          Scaling Successful Companies
        </h2>

        <div className="scaling-grid" data-reveal-group>
          {/* Team mosaic: a 4x4 tile lattice with four portraits floated
              off-grid, exactly as in the reference. */}
          <article className="scaling-card scaling-team">
            <div className="scaling-mosaic" aria-hidden="true">
              <div className="scaling-tiles">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span key={i} />
                ))}
              </div>
              {PORTRAITS.map((p) => (
                <figure key={p.src} className={`scaling-portrait ${p.className}`}>
                  <img src={p.src} width={320} height={320} alt="" loading="lazy" decoding="async" />
                </figure>
              ))}
            </div>
            <div className="scaling-team-foot">
              <p className="scaling-team-caption">Get to know our dream team</p>
              <Link to="/build" className="scaling-chat">
                <span className="scaling-chat-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 15 15">
                    <circle cx="3" cy="3" r="1.7" fill="#171410" />
                    <circle cx="12" cy="3" r="1.7" fill="#171410" />
                    <circle cx="3" cy="12" r="1.7" fill="#171410" />
                    <circle cx="12" cy="12" r="1.7" fill="#171410" />
                  </svg>
                </span>
                Chat with Manu
              </Link>
            </div>
          </article>

          {/* Stat */}
          <article className="scaling-card scaling-stat">
            <div className="scaling-stat-deco" aria-hidden="true" />
            <p className="scaling-stat-num">100+</p>
            <p className="scaling-stat-label">Companies served</p>
            <p className="scaling-stat-copy">
              We design and build websites that drive results and help your business grow. No
              Calls. No BS. Just Results.
            </p>
          </article>

          {/* Client rail — the third chip is clipped by the card edge. */}
          <article className="scaling-card scaling-clients">
            <ul className="scaling-client-rail">
              {CLIENTS.map((c) => (
                <li key={c.name} className="scaling-client-chip">
                  <span className="scaling-client-mark" aria-hidden="true">
                    {c.mark}
                  </span>
                  {c.name}
                </li>
              ))}
            </ul>
          </article>

          {/* Testimonial */}
          <figure className="scaling-card scaling-quote">
            <div className="scaling-quote-deco" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, i) => (
                <span key={i} />
              ))}
            </div>
            <p className="scaling-quote-name">Primer</p>
            <blockquote className="scaling-quote-text">
              <p>
                &ldquo;Since adding the AI assistant to our store, our support load has dropped by
                nearly 60% Customers now get instant answers about supplements, dosages.&rdquo;
              </p>
            </blockquote>
            <p className="scaling-quote-author">
              <strong>— James Finley</strong> <span>Founder, Primer</span>
            </p>
          </figure>

          {/* Tech rail */}
          <article className="scaling-card scaling-tech">
            <p className="scaling-tech-label">Technologies we use</p>
            <div className="scaling-tech-rail">
              <ul>
                <li className="scaling-tech-tile scaling-tech-fade-start" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24">
                    <path
                      d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5z"
                      fill="#f0c040"
                    />
                  </svg>
                </li>
                {TECH.map((t) => (
                  <li key={t.name} className="scaling-tech-tile">
                    <img src={t.src} width={26} height={26} alt="" loading="lazy" decoding="async" />
                    <span className="sr-only">{t.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
