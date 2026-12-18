/** Shared Tailwind recipes for the builder's editor controls.
 *
 *  Existing semantic class names stay in each recipe because the headless
 *  QA scripts and a few tests use them as DOM hooks. Layout, type, spacing,
 *  colour and control states are all Tailwind utilities over the page tokens
 *  declared in styles.css.
 */

export const PANEL =
  "panel my-5 rounded-[14px] border border-edge p-4 shadow-[0_2px_0_var(--edge)]";
export const PANEL_HEADING =
  "panel-heading flex items-baseline justify-between gap-2.5";
export const PANEL_TITLE = "panel-title m-0 text-[15px] font-bold";
export const MUTED_SMALL = "muted small text-[13px] text-muted";
export const SMALL_HINT = "muted small m-0 text-[12px] leading-normal text-muted";
export const FIELD =
  "field flex flex-col gap-1.25 text-[13px] text-muted [&_input]:min-h-11 [&_input]:rounded-lg [&_input]:border [&_input]:border-line [&_input]:bg-transparent [&_input]:px-2.5 [&_input]:py-2 [&_input]:text-sm [&_input]:text-fg [&_select]:min-h-11 [&_select]:rounded-lg [&_select]:border [&_select]:border-line [&_select]:bg-transparent [&_select]:px-2.5 [&_select]:py-2 [&_select]:text-sm [&_select]:text-fg max-[900px]:[&_input]:text-base max-[900px]:[&_select]:text-base";
export const FIELD_FIELDSET =
  `${FIELD} m-0 min-w-0 border-0 p-0 [&_legend]:px-0 [&_legend]:pt-0 [&_legend]:pb-[5px] [&_legend]:text-[13px] [&_legend]:text-muted`;
export const FIELDSET =
  `${FIELD_FIELDSET} media-controls mt-3 border-t border-t-line pt-2.5 [&_legend]:pb-1.5 [&_input[type=color]]:h-8 [&_input[type=color]]:w-full [&_input[type=color]]:rounded-md [&_input[type=color]]:border [&_input[type=color]]:border-line [&_input[type=color]]:bg-transparent [&_input[type=color]]:p-0.5`;
export const FIELD_LABEL_ROW = "flex justify-between gap-2";
export const FIELD_VALUE = "field-value text-[11px] text-muted";
export const TWO_FIELDS = "two-fields grid grid-cols-2 gap-2";
export const ROW = "row flex flex-wrap items-center gap-4";
export const CHECK = "check flex items-center gap-2 py-0.75 text-[13px]";
export const FILE_CONTROL =
  "file sticker-choice relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 has-[input:focus-visible]:[outline:3px_solid_var(--focus)] has-[input:focus-visible]:outline-offset-2";
