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
    <div className="panel bad validation" role="alertdialog" aria-label="Export check">
      <strong>
        {errors > 0
          ? `${errors} problem${errors === 1 ? "" : "s"} would be rejected by the store`
          : "Worth a look before you upload"}
      </strong>
      <p className="muted small">
        Nothing has been downloaded yet.{" "}
        {warnings > 0
          ? `${warnings} warning${warnings === 1 ? "" : "s"} and ${errors} error${errors === 1 ? "" : "s"} in this set.`
          : `${errors} error${errors === 1 ? "" : "s"} in this set.`}
      </p>

      <ul className="issues">
        {validation.issues.map((issue, index) => (
          <li key={`${issue.code}-${issue.assetId ?? "set"}-${index}`} className={issue.severity}>
            <span className="badge">{issue.severity}</span>{" "}
            {issue.assetId ? <code>{issue.assetId}</code> : <em>whole set</em>}{" "}
            {issue.message}
          </li>
        ))}
      </ul>

      <div className="row">
        <button type="button" onClick={onBack}>
          Go back
        </button>
        <button type="button" className="primary" onClick={onExportAnyway}>
          Export anyway
        </button>
      </div>

      <p className="muted small">
        Export anyway downloads <code>{fileName}</code> unchanged. Files are not fixed for
        you, and the store may reject them.
      </p>
    </div>
  );
}
