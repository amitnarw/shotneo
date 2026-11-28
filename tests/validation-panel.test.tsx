import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ValidationPanel from "../src/app/components/ValidationPanel";
import type { SetValidation } from "../src/core/specs";

/**
 * The panel is tested through its markup because its contract is presentational:
 * every issue, whose file it belongs to, and a single explicit action.
 */

const VALIDATION: SetValidation = {
  ok: false,
  issues: [
    {
      code: "alpha",
      severity: "error",
      assetId: "apple/1320x2868/01-hero.png",
      message: "This image has transparency. Apple rejects screenshots with an alpha channel.",
    },
    {
      code: "required",
      severity: "warning",
      message: "No iPhone 6.1-inch screenshot.",
    },
  ],
};

describe("ValidationPanel", () => {
  it("shows every issue with its asset", () => {
    const html = renderToStaticMarkup(
      <ValidationPanel
        validation={VALIDATION}
        fileName="shotwright-apple-minimal-01.zip"
        onExportAnyway={() => {}}
        onBack={() => {}}
      />,
    );

    expect(html).toContain("1 problem");
    expect(html).toContain("alpha channel");
    expect(html).toContain("apple/1320x2868/01-hero.png");
    expect(html).toContain("iPhone 6.1-inch");
    expect(html).toContain("whole set");
  });

  it("puts the risky action behind an explicit, named button", () => {
    const html = renderToStaticMarkup(
      <ValidationPanel
        validation={VALIDATION}
        fileName="shotwright-apple-minimal-01.zip"
        onExportAnyway={() => {}}
        onBack={() => {}}
      />,
    );

    expect(html).toContain("Export anyway");
    expect(html).toContain("Go back");
    expect(html).toContain("Nothing has been downloaded yet");
    expect(html).toContain("shotwright-apple-minimal-01.zip");
  });

  it("does not claim the files were fixed", () => {
    const html = renderToStaticMarkup(
      <ValidationPanel
        validation={VALIDATION}
        fileName="set.zip"
        onExportAnyway={() => {}}
        onBack={() => {}}
      />,
    );
    expect(html).toContain("unchanged");
    expect(html).toMatch(/may reject/i);
  });
});
