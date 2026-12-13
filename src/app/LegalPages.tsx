/**
 * The two pages that answer the questions a free tool gets asked.
 *
 * Privacy is written against what the code actually does, not against a template:
 * one optional POST, descriptors only, no analytics in the page. Device frames is the
 * legal explanation for drawing our own shells instead of shipping Apple artwork.
 */

export function PrivacyPage({ onBack }: { onBack: () => void }) {
  return (
    <article className="panel legal">
      <p className="muted small">
        <button type="button" className="link" onClick={onBack}>
          Back to the tool
        </button>
      </p>

      <h2>Privacy</h2>
      <p>
        Shotneo runs in your browser. Your screenshots are decoded and rendered in this
        tab. They are never uploaded, and there is no account, no database and no sign-in.
      </p>

      <h3>What stays on your device</h3>
      <ul>
        <li>Every screenshot you add, at full resolution.</li>
        <li>The rendered PNGs and the ZIP, until you download them.</li>
        <li>Your headlines, template choice and taste settings.</li>
        <li>A saved project file, if you choose to save one.</li>
      </ul>

      <h3>The one network call</h3>
      <p>
        “Write with AI” is optional. When you click it, the app sends a POST to{" "}
        <code>/ai/copy</code> containing:
      </p>
      <ul>
        <li>up to eight screen summaries from the analyzer: screen kind, row counts and a one-line description;</li>
        <li>your copy tone and target store;</li>
        <li>the app name, but only if you typed it yourself;</li>
        <li>the list of banned claim words.</li>
      </ul>
      <p>
        It does not contain images, pixels, file names, bundle identifiers, advertising
        identifiers or anything else that identifies you. The worker may cache that
        descriptor request for up to 30 days so an unchanged set does not call a model
        twice; the cache contains text, never an image. If the worker is unavailable,
        nothing is sent again and the template copy is used.
      </p>

      <h3>What this site does not do</h3>
      <ul>
        <li>No analytics or tracking scripts are loaded.</li>
        <li>No advertising network is loaded in this build.</li>
        <li>No cookies are set by the app.</li>
      </ul>
      <p className="muted small">
        The static host may record standard request logs, such as IP address and time,
        like any web server. Those logs are not used by shotneo.
      </p>
    </article>
  );
}

export function DeviceFramesPage({ onBack }: { onBack: () => void }) {
  return (
    <article className="panel legal">
      <p className="muted small">
        <button type="button" className="link" onClick={onBack}>
          Back to the tool
        </button>
      </p>

      <h2>Device frames</h2>
      <p>
        Every phone shell in this tool is a generic vector shape drawn in code: rounded
        rectangle, bezel, screen cut-out and, where relevant, a camera island or punch
        hole. None of it is Apple marketing artwork, and no Apple product image is
        downloaded, traced or redistributed.
      </p>

      <h3>Why it is drawn rather than licensed</h3>
      <p>
        Apple’s product images and marketing frames are copyrighted and come with
        restrictions on commercial use and modification. A free tool that shipped them
        would put every user’s listing at risk, so the safe option is a neutral shell that
        reads as a phone without pretending to be a specific product photograph.
      </p>

      <h3>Play is frameless</h3>
      <p>
        Google Play screenshots are rendered as flat, hard-edged crops with no device
        shell. Play’s guidance favours the interface itself, and a generic phone frame
        adds nothing a shopper needs.
      </p>

      <h3>Trademarks</h3>
      <p>
        “iPhone”, “App Store” and “Google Play” are trademarks of their owners. They are
        used here only to name the target sizes and consoles. Shotneo is not affiliated
        with or endorsed by Apple or Google.
      </p>
    </article>
  );
}

export function TermsPage({ onBack }: { onBack: () => void }) {
  return (
    <article className="panel legal">
      <p className="muted small">
        <button type="button" className="link" onClick={onBack}>
          Back to the tool
        </button>
      </p>

      <h2>Terms of use</h2>
      <p>
        Shotneo is a free tool that turns screenshots you supply into store-ready images,
        rendered entirely in your browser. By using it you agree to these terms.
      </p>

      <h3>Your content</h3>
      <p>
        Your screenshots, logos and text stay on your device and are never uploaded to
        us. You are responsible for having the right to use everything you put into the
        tool, including app UI, artwork, fonts and trademarks, and for the accuracy of
        any claims (ratings, statistics, awards) drawn on your images.
      </p>

      <h3>No guarantee of store acceptance</h3>
      <p>
        Shotneo renders files at the exact sizes the stores publish and flags known
        policy problems, but Apple and Google change their rules and review decisions
        are human. Exports are provided “as is”, without warranty of acceptance or of
        conversion performance.
      </p>

      <h3>Trademarks</h3>
      <p>
        Apple, App Store, iPhone, iPad, Google Play and Android are trademarks of their
        respective owners. Shotneo is not affiliated with or endorsed by Apple or Google.
        Device frames drawn by Shotneo are generic vector shells, not manufacturer
        artwork.
      </p>

      <h3>Acceptable use</h3>
      <p>
        Do not use Shotneo to create misleading listings — for example fake UI, invented
        ratings or awards, or screenshots that do not show your real app. Store review
        may reject such listings regardless of the tool used to make them.
      </p>

      <h3>Contact</h3>
      <p>
        Questions or bug reports: <a href="mailto:hello@shotneo.com">hello@shotneo.com</a>.
      </p>
    </article>
  );
}
