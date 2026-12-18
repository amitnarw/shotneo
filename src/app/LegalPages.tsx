/**
 * The two pages that answer the questions a free tool gets asked.
 *
 * Privacy is written against what the code actually does, not against a template:
 * one optional request, short screen summaries only, no analytics in the page.
 * Device frames is the legal explanation for drawing our own shells instead of
 * shipping Apple artwork.
 */

import { Link } from "react-router";
import { StickerGlyph, StickerTile } from "./components/Sticker";

export function PrivacyPage() {
  return (
    <article className="panel legal mx-auto mb-6 max-w-190 rounded-[10px] border border-edge p-4 leading-[1.65] [&_a]:underline [&_h2]:mt-0 [&_h3]:mb-1.5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-[22px]">
      <p className="text-[13px] text-muted">
        <Link to="/build" className="text-xs text-muted underline">
          Back to the tool
        </Link>
      </p>

      <h2 className="flex items-center gap-3">
        <StickerTile tone="teal" size={36} tilt={-6} aria-hidden="true">
          <StickerGlyph name="poster" />
        </StickerTile>
        Privacy
      </h2>
      <p>
        shotneo runs in your browser. Your screenshots are opened and drawn in this tab.
        They are never uploaded. There is no account, no database, and no sign-in.
      </p>

      <h3>What stays on your device</h3>
      <ul>
        <li>Every screenshot you add, at full size.</li>
        <li>The PNGs and the ZIP, until you download them.</li>
        <li>Your headlines, template choice, and taste settings.</li>
        <li>A saved project file, if you save one.</li>
      </ul>

      <h3>The one network call</h3>
      <p>
        “Write with AI” is optional. If you click it, the app sends a request to{" "}
        <code>/ai/copy</code> with:
      </p>
      <ul>
        <li>up to eight short screen summaries: screen kind, row counts, and one line of description;</li>
        <li>the tone you picked and which store it is for;</li>
        <li>the app name, only if you typed it yourself;</li>
        <li>the list of banned claim words.</li>
      </ul>
      <p>
        It never contains images, pixels, or file names, and nothing in it identifies
        you. The server may cache that text request for up to 30 days, so an unchanged set
        does not call a model twice. The cache holds text only, never an image. If the
        server is down, nothing is sent and the template copy is used instead.
      </p>

      <h3>What this site does not do</h3>
      <ul>
        <li>No analytics or tracking scripts.</li>
        <li>No advertising network in this build.</li>
        <li>No cookies set by the app.</li>
      </ul>
      <p className="text-[13px] text-muted">
        The host may keep standard server logs, like IP address and time. shotneo does not
        use those logs.
      </p>
    </article>
  );
}

export function DeviceFramesPage() {
  return (
    <article className="panel legal mx-auto mb-6 max-w-190 rounded-[10px] border border-edge p-4 leading-[1.65] [&_a]:underline [&_h2]:mt-0 [&_h3]:mb-1.5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-[22px]">
      <p className="text-[13px] text-muted">
        <Link to="/build" className="text-xs text-muted underline">
          Back to the tool
        </Link>
      </p>

      <h2 className="flex items-center gap-3">
        <StickerTile tone="yellow" size={36} tilt={-6} aria-hidden="true">
          <StickerGlyph name="dots" />
        </StickerTile>
        Device frames
      </h2>
      <p>
        Every phone shell in this tool is a simple shape drawn in code: rounded rectangle,
        bezel, screen cut-out, and sometimes a camera island or punch hole. None of it is
        Apple artwork. No Apple product image is downloaded, traced, or reused.
      </p>

      <h3>Why we draw our own</h3>
      <p>
        Apple’s product images are copyrighted, with rules on commercial use and changes.
        A free tool that shipped them would put every user’s listing at risk. A neutral
        shell reads as a phone without pretending to be a real product photo.
      </p>

      <h3>Play has no frame</h3>
      <p>
        Google Play screenshots are flat crops with no device shell. Play’s guidance
        favours the interface itself. A generic phone frame adds nothing a shopper needs.
      </p>

      <h3>Trademarks</h3>
      <p>
        “iPhone”, “App Store”, and “Google Play” belong to their owners. They are used
        here only to name the target sizes and store pages. shotneo is not affiliated with
        or endorsed by Apple or Google.
      </p>
    </article>
  );
}

export function TermsPage() {
  return (
    <article className="panel legal mx-auto mb-6 max-w-190 rounded-[10px] border border-edge p-4 leading-[1.65] [&_a]:underline [&_h2]:mt-0 [&_h3]:mb-1.5 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-[22px]">
      <p className="text-[13px] text-muted">
        <Link to="/build" className="text-xs text-muted underline">
          Back to the tool
        </Link>
      </p>

      <h2 className="flex items-center gap-3">
        <StickerTile tone="pink" size={36} tilt={-6} aria-hidden="true">
          <StickerGlyph name="spark" />
        </StickerTile>
        Terms of use
      </h2>
      <p>
        shotneo is a free tool. It turns screenshots you supply into store-ready images,
        all in your browser. By using it you agree to these terms.
      </p>

      <h3>Your content</h3>
      <p>
        Your screenshots, logos, and text stay on your device. They are never uploaded.
        You are responsible for having the right to use everything you put into the tool.
        That includes app screens, artwork, fonts, and trademarks. You are also
        responsible for any claims on your images, such as ratings, statistics, or awards.
      </p>

      <h3>No guarantee of store acceptance</h3>
      <p>
        shotneo renders files at the exact sizes the stores publish. It also flags known
        policy problems. But Apple and Google change their rules, and review decisions are
        made by people. Exports are provided “as is”, with no promise that a store will
        accept them or that they will perform well.
      </p>

      <h3>Trademarks</h3>
      <p>
        Apple, App Store, iPhone, iPad, Google Play, and Android are trademarks of their
        owners. shotneo is not affiliated with or endorsed by Apple or Google. Device
        frames drawn by shotneo are generic shapes, not manufacturer artwork.
      </p>

      <h3>Acceptable use</h3>
      <p>
        Do not use shotneo to make misleading listings. Fake screens, invented ratings or
        awards, and screenshots that do not show your real app are not okay. Store review
        may reject such listings no matter which tool made them.
      </p>

      <h3>Contact</h3>
      <p>
        Questions or bug reports: <a href="mailto:hello@shotneo.com">hello@shotneo.com</a>.
      </p>
    </article>
  );
}
