import type { SetValidation } from "../../core/specs";
import { errorCount, warningCount } from "../exportGate";

/**
 * The export check.
 *
 * Functional on purpose: it lists every issue with the file that caused it and puts
 * the risky action behind one explicit click. It does not invent extra confirmation
 * steps, and "Go back" throws the rendered archive away rather than caching it.
 */

export interface ValidationPanelProps {
  validation: SetValidation;
  fileName: string;
  onExportAnyway: () => void;
  onBack: () => void;
}

export default function ValidationPanel({
  validation,
  fileName,
  onExportAnyway,
  onBack,
}: ValidationPanelProps) {
  const errors = errorCount(validation);
  const warnings = warningCount(validation);

  return (
    <div
      className="panel bad validation mb-4 rounded-[10px] border border-[color-mix(in_srgb,var(--bad)_50%,var(--line))] p-4"
      role="alertdialog"
      aria-label="Export check"
    >
      <strong>
        {errors > 0
          ? `${errors} problem${errors === 1 ? "" : "s"} would be rejected by the store`
          : "Worth a look before you upload"}
      </strong>
      <p className="text-[13px] text-muted">
        Nothing has been downloaded yet.{" "}
        {warnings > 0
          ? `${warnings} warning${warnings === 1 ? "" : "s"} and ${errors} error${errors === 1 ? "" : "s"} in this set.`
          : `${errors} error${errors === 1 ? "" : "s"} in this set.`}
      </p>

      <ul className="my-3 flex list-disc flex-col gap-1.75 pl-4.5 text-[13px]">
        {validation.issues.map((issue, index) => (
          <li
            key={`${issue.code}-${issue.assetId ?? "set"}-${index}`}
            className={issue.severity === "error" ? "text-bad" : "text-warn"}
          >
            <span className="mr-0.5 inline-flex items-center rounded-[5px] border border-line px-1.5 py-0.5 text-[11px] font-bold tracking-[0.06em] uppercase text-muted">{issue.severity}</span>{" "}
            {issue.assetId ? <code className="text-xs opacity-85">{issue.assetId}</code> : <em>whole set</em>}{" "}
            {issue.message}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="sticker-btn sticker-btn-sm"
          data-tone="paper"
          onClick={onBack}
        >
          Go back
        </button>
        <button
          type="button"
          className="sticker-btn sticker-btn-sm"
          data-tone="orange"
          onClick={onExportAnyway}
        >
          Export anyway
        </button>
      </div>

      <p className="text-[13px] text-muted">
        Export anyway downloads <code>{fileName}</code> unchanged. Files are not fixed for
        you, and the store may reject them.
      </p>
    </div>
  );
}
